#!/usr/bin/env bash
# Smoke test against a running API (default http://localhost:4000).
# Hits every endpoint, places a real order, files a real inquiry and checks the stock ledger moved.
#   npm run smoke -w @boldstone/api            (API must be running: npm run start:dev -w @boldstone/api)
set -uo pipefail

BASE="${API_URL:-http://localhost:4000}/api/v1"
PASS=0
FAIL=0

check() { # name, expected status, actual status, extra
  if [[ "$2" == "$3" ]]; then PASS=$((PASS + 1)); printf "  ✓ %-44s %s %s\n" "$1" "$3" "${4:-}";
  else FAIL=$((FAIL + 1)); printf "  ✗ %-44s expected %s got %s %s\n" "$1" "$2" "$3" "${4:-}"; fi
}

req() { # method path [body] → sets STATUS and BODY
  local method=$1 path=$2 body=${3:-}
  local out
  if [[ -n "$body" ]]; then
    out=$(curl -s -m 10 -w $'\n%{http_code}' -X "$method" -H 'content-type: application/json' -d "$body" "$BASE$path")
  else
    out=$(curl -s -m 10 -w $'\n%{http_code}' -X "$method" "$BASE$path")
  fi
  STATUS=$(tail -n1 <<<"$out")
  BODY=$(sed '$d' <<<"$out")
}

stock_of() { # sku → available units from GET /products
  req GET /products
  jq -r --arg sku "$1" '[.[].variants[] | select(.sku == $sku) | .stock][0]' <<<"$BODY"
}

echo "Smoke test → $BASE"

req GET /health;                         check "GET /health" 200 "$STATUS" "$(jq -c '{status,db,jobs}' <<<"$BODY")"
req GET /products;                       check "GET /products" 200 "$STATUS" "$(jq -r 'length' <<<"$BODY") products"
req GET /products/legacy-coffee-estate;  check "GET /products/:slug" 200 "$STATUS" "$(jq -c '[.name, (.variants|map({sku,stock}))]' <<<"$BODY")"
req GET /products/no-such-coffee;        check "GET /products/:slug (unknown → 404)" 404 "$STATUS"
req GET /lots;                           check "GET /lots" 200 "$STATUS" "$(jq -c 'map(.status)' <<<"$BODY")"
req GET "/lots?species=arabica";         check "GET /lots?species=arabica" 200 "$STATUS" "$(jq -c 'map(.code)' <<<"$BODY")"
req GET "/lots?status=bogus";            check "GET /lots?status=bogus (→ 400)" 400 "$STATUS"
req GET /lots/BSL-26-KYE-01;             check "GET /lots/:code" 200 "$STATUS" "$(jq -c '{code,cupScore,status,price}' <<<"$BODY")"
req GET /regions;                        check "GET /regions" 200 "$STATUS" "$(jq -r 'length' <<<"$BODY") regions"
req GET /farms;                          check "GET /farms" 200 "$STATUS" "$(jq -r 'length' <<<"$BODY") farms"
req GET /farms/legacy-coffee-estate;     check "GET /farms/:id" 200 "$STATUS" "$(jq -r '.name' <<<"$BODY")"
req GET /trace/BSK-2611-0142;            check "GET /trace/:code" 200 "$STATUS" "$(jq -c '{code,roastBatch,events:(.events|length)}' <<<"$BODY")"
req GET /trace/NOPE-0000;                check "GET /trace/:code (unknown → 404)" 404 "$STATUS"

BEFORE_KYE=$(stock_of BS-KYE-500)
BEFORE_TOR=$(stock_of BS-TOR-250)

CHECKOUT='{
  "lines": [
    {"key":"a","productSlug":"legacy-coffee-estate","sku":"BS-KYE-500","grind":"ground","quantity":2,"purchase":"one-time"},
    {"key":"b","productSlug":"tooro-house-blend","sku":"BS-TOR-250","grind":"whole-bean","quantity":1,"purchase":"one-time"}
  ],
  "customer": {"fullName":"Smoke Test","email":"smoke@example.com","phone":"0412 345 678"},
  "delivery": {"zone":"australia","line1":"12 Smith Street","suburb":"Fitzroy","state":"VIC","postcode":"3065"},
  "payment": "card"
}'
req POST /checkout "$CHECKOUT";          check "POST /checkout (guest, one-off)" 201 "$STATUS" "$(jq -c '{orderNumber,status,total}' <<<"$BODY")"
ORDER_NUMBER=$(jq -r '.orderNumber' <<<"$BODY")
GUEST_SUB=$(jq -c '.lines[0].purchase = "subscription" | .lines[0].frequency = "monthly"' <<<"$CHECKOUT")
req POST /checkout "$GUEST_SUB";         check "POST /checkout (guest subscription → 401, sign in first)" 401 "$STATUS"
echo "    nextStep: $(jq -r '.nextStep' <<<"$BODY")"

AFTER_KYE=$(stock_of BS-KYE-500)
AFTER_TOR=$(stock_of BS-TOR-250)
check "ledger: BS-KYE-500 reserved 2" "$((BEFORE_KYE - 2))" "$AFTER_KYE" "($BEFORE_KYE → $AFTER_KYE)"
check "ledger: BS-TOR-250 reserved 1" "$((BEFORE_TOR - 1))" "$AFTER_TOR" "($BEFORE_TOR → $AFTER_TOR)"

TOO_MANY='{"lines":[{"key":"x","productSlug":"fort-portal-dark","sku":"BS-FPD-1000","grind":"whole-bean","quantity":20,"purchase":"one-time"}],
  "customer":{"fullName":"Smoke Test","email":"smoke@example.com","phone":"+61412345678"},
  "delivery":{"zone":"australia","line1":"1 Collins Street","suburb":"Melbourne","state":"VIC","postcode":"3000"},"payment":"card"}'
req POST /checkout "$TOO_MANY";          check "POST /checkout (too many → 409)" 409 "$STATUS" "$(jq -c '.message' <<<"$BODY")"

BAD='{"lines":[],"customer":{"fullName":"x","email":"not-an-email","phone":"12"},"delivery":{"zone":"mars","line1":"","suburb":"","state":"XX","postcode":"30"},"payment":"bitcoin"}'
req POST /checkout "$BAD";               check "POST /checkout (invalid → 400)" 400 "$STATUS" "$(jq -c '.message | length' <<<"$BODY") problems"

INQ='{"type":"sample","lotCodes":["BSL-26-KYE-01","bsl-26-rwz-03"],"company":"Hill & Harbour Roasters","contactName":"Sam Okello",
  "email":"sam@example.com","country":"United Kingdom","roasterType":"specialty-roaster","volumeBags":10,"message":"Two 300 g samples please"}'
req POST /inquiries "$INQ";              check "POST /inquiries" 201 "$STATUS" "$(jq -c '{reference,nextStep}' <<<"$BODY")"

SOLD='{"type":"sample","lotCodes":["BSL-26-RWZ-01"],"company":"Hill & Harbour","contactName":"Sam","email":"sam@example.com","country":"UK"}'
req POST /inquiries "$SOLD";             check "POST /inquiries (sold-out lot → 409)" 409 "$STATUS"

req POST /payments/webhooks/manual '{}'; check "POST /payments/webhooks/manual (→ 400)" 400 "$STATUS"

DOCS=$(curl -s -m 10 -o /dev/null -w '%{http_code}' "${API_URL:-http://localhost:4000}/api/docs-json")
check "GET /api/docs-json (OpenAPI)" 200 "$DOCS"

# Back office (optional): SMOKE_STAFF_USER / SMOKE_STAFF_PASS for an Orders or Owner account,
# SMOKE_VIEWER_USER / SMOKE_VIEWER_PASS for a Viewer account.
staff_token() { # user pass → token
  curl -s -m 10 -X POST -H 'content-type: application/json' \
    -d "$(jq -nc --arg u "$1" --arg p "$2" '{username:$u,password:$p}')" "$BASE/admin/auth/login" | jq -r '.token // empty'
}
if [[ -n "${SMOKE_STAFF_USER:-}" && -n "${SMOKE_STAFF_PASS:-}" ]]; then
  TOKEN=$(staff_token "$SMOKE_STAFF_USER" "$SMOKE_STAFF_PASS")
  check "POST /admin/auth/login" "true" "$([[ -n "$TOKEN" ]] && echo true || echo false)"
  S=$(curl -s -m 10 -o /dev/null -w '%{http_code}' -H "authorization: Bearer $TOKEN" "$BASE/admin/orders?tab=awaiting-payment")
  check "GET /admin/orders" 200 "$S"
  S=$(curl -s -m 10 -o /dev/null -w '%{http_code}' "$BASE/admin/orders")
  check "GET /admin/orders without sign-in (→ 401)" 401 "$S"
  S=$(curl -s -m 10 -o /dev/null -w '%{http_code}' -X POST -H "authorization: Bearer $TOKEN" -H 'content-type: application/json' \
    -d '{"carrier":"Australia Post","trackingNumber":"SMOKE"}' "$BASE/admin/orders/$ORDER_NUMBER/ship")
  check "POST /admin/orders/:n/ship (unpaid → 400)" 400 "$S"
fi
if [[ -n "${SMOKE_VIEWER_USER:-}" && -n "${SMOKE_VIEWER_PASS:-}" ]]; then
  VTOKEN=$(staff_token "$SMOKE_VIEWER_USER" "$SMOKE_VIEWER_PASS")
  S=$(curl -s -m 10 -o /dev/null -w '%{http_code}' -X POST -H "authorization: Bearer $VTOKEN" -H 'content-type: application/json' \
    -d "{\"numbers\":[\"$ORDER_NUMBER\"],\"to\":\"roasting\"}" "$BASE/admin/orders/move")
  check "Viewer can't change orders (→ 403)" 403 "$S"
fi

echo
echo "Order placed: $ORDER_NUMBER"
echo "Passed: $PASS  Failed: $FAIL"
[[ $FAIL -eq 0 ]]
