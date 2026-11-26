// Legal text carried over word for word from the reference site (effective 1 Aug 2026).
// NOTE: written for land leasing; retail coffee, delivery, refunds and B2B sales terms still need adding.

export type LegalBlock = { t: "h" | "sub" | "p" | "li"; x: string };
export interface LegalDoc { updated: string | null; blocks: LegalBlock[] }

export const privacy: LegalDoc = {
 "updated": "Last Updated: August 1, 2026",
 "blocks": [
  {
   "t": "p",
   "x": "Boldstone Property Investments LLC, its subsidiaries and affiliates (\"Boldstone,\" \"we,\" \"us,\" or \"our\") respects your privacy. This Privacy Policy (\"Policy\") describes how we collect, use, process, disclose, and safeguard your information when you engage with our coffee farming and trade platform and related services (collectively, the \"Services\")."
  },
  {
   "t": "p",
   "x": "This Policy applies to all services offered by Boldstone Property Investments in Uganda and internationally where expressly adopted."
  },
  {
   "t": "p",
   "x": "We are committed to complying with the Data Protection and Privacy Act, 2019 (Uganda) and applicable regulations."
  },
  {
   "t": "h",
   "x": "1. Information We Collect"
  },
  {
   "t": "p",
   "x": "We may collect personal information to provide, improve, market, and legally administer our Services."
  },
  {
   "t": "p",
   "x": "\"Personal Information\" refers to information that identifies you directly or indirectly."
  },
  {
   "t": "p",
   "x": "You may not be required to provide all requested Personal Information; however, failure to provide certain information may limit our ability to offer certain services."
  },
  {
   "t": "sub",
   "x": "Categories of Personal Information We May Collect"
  },
  {
   "t": "sub",
   "x": "A. Identifiers"
  },
  {
   "t": "li",
   "x": "Full name"
  },
  {
   "t": "li",
   "x": "National ID number / Passport number"
  },
  {
   "t": "li",
   "x": "Tax Identification Number (TIN)"
  },
  {
   "t": "li",
   "x": "Physical and postal address"
  },
  {
   "t": "li",
   "x": "Email address"
  },
  {
   "t": "li",
   "x": "Phone number"
  },
  {
   "t": "li",
   "x": "Date of birth"
  },
  {
   "t": "li",
   "x": "IP address"
  },
  {
   "t": "li",
   "x": "Device identifiers"
  },
  {
   "t": "sub",
   "x": "B. Financial Information"
  },
  {
   "t": "li",
   "x": "Bank account details"
  },
  {
   "t": "li",
   "x": "Source of funds"
  },
  {
   "t": "li",
   "x": "Income verification"
  },
  {
   "t": "li",
   "x": "Investment experience"
  },
  {
   "t": "li",
   "x": "Risk tolerance"
  },
  {
   "t": "li",
   "x": "Transaction history"
  },
  {
   "t": "li",
   "x": "Capital contributions"
  },
  {
   "t": "sub",
   "x": "C. Professional Information"
  },
  {
   "t": "li",
   "x": "Employment details"
  },
  {
   "t": "li",
   "x": "Business ownership information"
  },
  {
   "t": "sub",
   "x": "D. Website & Technical Data"
  },
  {
   "t": "li",
   "x": "Browsing activity"
  },
  {
   "t": "li",
   "x": "Session data"
  },
  {
   "t": "li",
   "x": "Device type"
  },
  {
   "t": "li",
   "x": "Browser type"
  },
  {
   "t": "li",
   "x": "Location data (where permitted by law)"
  },
  {
   "t": "p",
   "x": "We may also generate anonymized or aggregated data that does not identify any individual."
  },
  {
   "t": "h",
   "x": "2. Sources of Information and Purpose of Collection"
  },
  {
   "t": "p",
   "x": "We collect Personal Information from the following sources:"
  },
  {
   "t": "sub",
   "x": "A. Directly From You"
  },
  {
   "t": "p",
   "x": "Partnership application forms, subscription agreements, email correspondence, investor onboarding processes, and Know Your Customer (KYC) compliance documentation."
  },
  {
   "t": "p",
   "x": "Purpose:"
  },
  {
   "t": "li",
   "x": "Provide and administer farming and trade services"
  },
  {
   "t": "li",
   "x": "Conduct due diligence and compliance checks"
  },
  {
   "t": "li",
   "x": "Prevent fraud and financial crime"
  },
  {
   "t": "li",
   "x": "Communicate activity updates"
  },
  {
   "t": "li",
   "x": "Fulfill legal obligations"
  },
  {
   "t": "sub",
   "x": "B. Third Parties"
  },
  {
   "t": "p",
   "x": "Financial institutions, regulatory authorities, credit reference bureaus, and professional advisors."
  },
  {
   "t": "p",
   "x": "Purpose:"
  },
  {
   "t": "li",
   "x": "Regulatory compliance"
  },
  {
   "t": "li",
   "x": "Identity verification"
  },
  {
   "t": "li",
   "x": "Anti-money laundering compliance"
  },
  {
   "t": "sub",
   "x": "C. Website Interactions"
  },
  {
   "t": "p",
   "x": "When you visit our website, we may collect technical information through cookies and analytics tools."
  },
  {
   "t": "p",
   "x": "Purpose:"
  },
  {
   "t": "li",
   "x": "Improve user experience"
  },
  {
   "t": "li",
   "x": "Enhance platform security"
  },
  {
   "t": "li",
   "x": "Analyze performance"
  },
  {
   "t": "li",
   "x": "Market our services"
  },
  {
   "t": "h",
   "x": "3. How We Share Information"
  },
  {
   "t": "p",
   "x": "We do not sell your Personal Information."
  },
  {
   "t": "p",
   "x": "We may share your information with:"
  },
  {
   "t": "sub",
   "x": "A. Operational Service Providers"
  },
  {
   "t": "p",
   "x": "Legal advisors, auditors, fund administrators, agricultural operators, and payment processors."
  },
  {
   "t": "sub",
   "x": "B. Regulatory and Government Authorities"
  },
  {
   "t": "p",
   "x": "Where required under Ugandan law or international regulations."
  },
  {
   "t": "sub",
   "x": "C. Professional Advisors"
  },
  {
   "t": "p",
   "x": "Accountants, compliance consultants, and legal counsel."
  },
  {
   "t": "sub",
   "x": "D. Business Transfers"
  },
  {
   "t": "p",
   "x": "In the event of restructuring, merger, or acquisition."
  },
  {
   "t": "p",
   "x": "All third parties are contractually required to protect your data."
  },
  {
   "t": "h",
   "x": "4. Cookies and Tracking Technologies"
  },
  {
   "t": "p",
   "x": "We use cookies and similar technologies to:"
  },
  {
   "t": "li",
   "x": "Improve website performance"
  },
  {
   "t": "li",
   "x": "Analyze traffic"
  },
  {
   "t": "li",
   "x": "Enhance security"
  },
  {
   "t": "li",
   "x": "Remember user preferences"
  },
  {
   "t": "p",
   "x": "You may disable cookies in your browser settings. Some website functions may be limited if cookies are disabled."
  },
  {
   "t": "h",
   "x": "5. Data Security"
  },
  {
   "t": "p",
   "x": "We implement administrative, technical, and physical safeguards to protect Personal Information against unauthorized access, loss, misuse, or alteration."
  },
  {
   "t": "p",
   "x": "However, no digital transmission or storage system can be guaranteed 100% secure."
  },
  {
   "t": "h",
   "x": "6. Data Retention"
  },
  {
   "t": "p",
   "x": "We retain Personal Information only as long as necessary to:"
  },
  {
   "t": "li",
   "x": "Fulfill service obligations"
  },
  {
   "t": "li",
   "x": "Comply with legal and tax requirements"
  },
  {
   "t": "li",
   "x": "Resolve disputes"
  },
  {
   "t": "li",
   "x": "Enforce agreements"
  },
  {
   "t": "p",
   "x": "Retention periods are guided by Ugandan regulatory requirements."
  },
  {
   "t": "h",
   "x": "7. Your Rights Under Ugandan Law"
  },
  {
   "t": "p",
   "x": "Under the Data Protection and Privacy Act, 2019 (Uganda), you have the right to:"
  },
  {
   "t": "li",
   "x": "Access your Personal Information"
  },
  {
   "t": "li",
   "x": "Request correction of inaccurate information"
  },
  {
   "t": "li",
   "x": "Request deletion where legally permissible"
  },
  {
   "t": "li",
   "x": "Withdraw consent (where processing is based on consent)"
  },
  {
   "t": "li",
   "x": "Object to certain types of processing"
  },
  {
   "t": "p",
   "x": "Requests may require identity verification."
  },
  {
   "t": "h",
   "x": "8. International Data Transfers"
  },
  {
   "t": "p",
   "x": "If you are located outside Uganda, your information may be processed in Uganda or other jurisdictions where our service providers operate, subject to appropriate safeguards."
  },
  {
   "t": "h",
   "x": "9. Updates to This Policy"
  },
  {
   "t": "p",
   "x": "We may update this Policy periodically. Updates will be posted on our website with a revised \"Last Updated\" date."
  },
  {
   "t": "h",
   "x": "10. Contact Us"
  },
  {
   "t": "p",
   "x": "If you have questions about this Privacy Policy or wish to exercise your rights, please contact us via"
  },
  {
   "t": "sub",
   "x": "boldstone.investments@gmail.com"
  }
 ]
};

export const terms: LegalDoc = {
 "updated": "Effective Date: August 1, 2026",
 "blocks": [
  {
   "t": "p",
   "x": "These Terms of Use (\"Terms\") govern your access to and use of the Boldstone Property Investments website ("
  },
  {
   "t": "p",
   "x": "https://www.boldstoneinvestments.com ), including the information, subscription services, land-leasing services, coffee farming services, payment facilities and other services made available through the website (collectively, the \"Service\")."
  },
  {
   "t": "p",
   "x": "By accessing, browsing or using this Website, creating an account, submitting an enquiry, subscribing to a farming plan, making a payment or otherwise using the Service, you acknowledge that you have read, understood and agree to be bound by these Terms. If you do not agree to these Terms, you should not use the Website or purchase any Services through it."
  },
  {
   "t": "p",
   "x": "These Terms should be read together with any applicable Lease Agreement, Privacy Policy, Refund Policy, Payment Terms or other agreement provided to you by Boldstone Property Investments LLC."
  },
  {
   "t": "h",
   "x": "1. Definitions and Interpretation"
  },
  {
   "t": "p",
   "x": "In these Terms, unless the context otherwise requires:"
  },
  {
   "t": "p",
   "x": "\"Account\" means the account or profile created by a User to access certain features of the Website or Services."
  },
  {
   "t": "p",
   "x": "\"Boldstone\", \"we\", \"us\" or \"our\" means Boldstone Property Investments LLC, and where applicable any affiliated or related entity through which the relevant Service is provided."
  },
  {
   "t": "p",
   "x": "\"Content\" means all text, graphics, photographs, videos, maps, illustrations, software, data, documents, logos, trademarks and other materials appearing on or forming part of the Website."
  },
  {
   "t": "p",
   "x": "\"Farm\" means the agricultural land, coffee plantation, agroforestry estate or designated farming area operated or managed by Boldstone for the purposes of providing the Services."
  },
  {
   "t": "p",
   "x": "\"Farming Plan\" means a subscription or service package offered by Boldstone under which a User may access land and/or receive coffee seedlings, planting, farm management, agronomy, maintenance, monitoring or other agricultural services as specified in the applicable plan."
  },
  {
   "t": "p",
   "x": "\"Lease\" means the separate written agreement between Boldstone, the relevant landowner and/or the User governing the User's lease or use of a specified portion of agricultural land. Where applicable, the Lease shall take precedence over these Terms in relation to rights and obligations concerning the leased land."
  },
  {
   "t": "p",
   "x": "\"Payment Information\" means information required to process a payment, including relevant card, billing and transaction information. Boldstone may use third-party payment processors to process payments and may not directly store complete payment-card information."
  },
  {
   "t": "p",
   "x": "\"Services\" means the land leasing, coffee farming, seedlings, farm management, agronomy, subscription and related services offered by Boldstone through the Website."
  },
  {
   "t": "p",
   "x": "\"Subscription\" means a recurring payment arrangement under which a User pays for a selected Farming Plan on a monthly or annual basis."
  },
  {
   "t": "p",
   "x": "\"User\", \"you\" or \"your\" means any individual, company, organisation or other person who accesses the Website or uses or purchases the Services."
  },
  {
   "t": "p",
   "x": "\"Website\" means the Boldstone website and any associated subdomains through which the Services are made available."
  },
  {
   "t": "h",
   "x": "2. About the Service"
  },
  {
   "t": "p",
   "x": "Boldstone provides access to agricultural land and professionally managed coffee-farming services designed to enable individuals, businesses and other customers to participate in coffee farming without necessarily purchasing agricultural land themselves."
  },
  {
   "t": "p",
   "x": "Depending on the Farming Plan selected, the Services may include:"
  },
  {
   "t": "li",
   "x": "access to a designated agricultural acre or other area of land;"
  },
  {
   "t": "li",
   "x": "coffee seedlings;"
  },
  {
   "t": "li",
   "x": "land preparation and planting;"
  },
  {
   "t": "li",
   "x": "farm establishment and maintenance;"
  },
  {
   "t": "li",
   "x": "agronomic and farm-management services;"
  },
  {
   "t": "li",
   "x": "crop monitoring;"
  },
  {
   "t": "li",
   "x": "sustainable and climate-resilient farming practices;"
  },
  {
   "t": "li",
   "x": "agroforestry and environmental management;"
  },
  {
   "t": "li",
   "x": "coffee harvesting and post-harvest support; and"
  },
  {
   "t": "li",
   "x": "other services expressly identified in the applicable Farming Plan."
  },
  {
   "t": "p",
   "x": "The specific services included in each plan, the applicable fees, payment schedule, establishment timeline and other conditions will be stated on the Website, subscription checkout page, order confirmation or applicable agreement."
  },
  {
   "t": "h",
   "x": "3. Land Leasing"
  },
  {
   "t": "p",
   "x": "A subscription or payment made through the Website does not, by itself, constitute a transfer of ownership of land to the User."
  },
  {
   "t": "p",
   "x": "Where a Farming Plan includes access to or leasing of agricultural land, the User's rights to the relevant land shall be governed by a separate Lease or other written land-use agreement."
  },
  {
   "t": "p",
   "x": "The Lease shall identify, where applicable, the leased area, location, term, rent, permitted use, rights of access, obligations of the parties, termination provisions and other material conditions."
  },
  {
   "t": "p",
   "x": "The User acknowledges that agricultural land remains subject to applicable Ugandan land laws and the rights of the registered proprietor or other lawful landowner. The Registration of Titles Act provides for the registration of qualifying leases, and the applicable requirements will depend on the nature and term of the Lease."
  },
  {
   "t": "p",
   "x": "Nothing on this Website should be interpreted as granting the User ownership, title or an interest in land beyond that expressly provided in a valid written agreement."
  },
  {
   "t": "h",
   "x": "4. Farming Plans and Subscriptions"
  },
  {
   "t": "p",
   "x": "Boldstone may offer Farming Plans on a monthly or annual basis."
  },
  {
   "t": "p",
   "x": "The Monthly Plan may allow a User to spread the cost of establishing a coffee farm over a defined subscription period, subject to the terms displayed at the time of purchase."
  },
  {
   "t": "p",
   "x": "The Annual Plan may require the User to pay the applicable annual subscription, seedling and farm-management charges upfront, in accordance with the selected plan."
  },
  {
   "t": "p",
   "x": "Unless otherwise stated, subscriptions automatically renew only where the User has expressly agreed to recurring payments and the applicable payment method remains valid."
  },
  {
   "t": "p",
   "x": "Boldstone reserves the right to change Farming Plans, pricing, included services or subscription structures for future subscriptions. Any change affecting an existing paid subscription will be communicated in accordance with these Terms and any applicable subscription agreement."
  },
  {
   "t": "h",
   "x": "5. Farm Establishment and Agricultural Services"
  },
  {
   "t": "p",
   "x": "Coffee is a perennial crop and requires time to establish before reaching commercial production. The timing of planting, growth, maturity and harvest depends on factors including weather, rainfall, soil conditions, altitude, disease pressure, agronomic practices and other circumstances beyond Boldstone's reasonable control."
  },
  {
   "t": "p",
   "x": "Where a Farming Plan provides for the establishment of a User's acre, Boldstone will undertake the relevant activities according to the applicable plan and its agronomic schedule."
  },
  {
   "t": "p",
   "x": "Boldstone will use reasonable professional efforts to manage the farm in accordance with appropriate agronomic and environmental practices. However, agricultural production is inherently subject to biological, climatic and market risks, and Boldstone does not guarantee a particular yield, harvest volume, coffee price or financial return."
  },
  {
   "t": "h",
   "x": "6. Sustainability and Agroforestry"
  },
  {
   "t": "p",
   "x": "Boldstone is developing its coffee farming operations around principles of sustainable agriculture and agroforestry."
  },
  {
   "t": "p",
   "x": "The Farm may incorporate native shade-tree species alongside coffee in an integrated agroforestry system designed to support soil health, biodiversity, microclimate regulation and long-term farm productivity."
  },
  {
   "t": "p",
   "x": "Boldstone may also implement water conservation, soil management, integrated pest management, climate-smart agriculture and other sustainable farming practices as appropriate to the Farm."
  },
  {
   "t": "p",
   "x": "The sustainability information presented on the Website describes Boldstone's intended farming approach and should not be interpreted as a guarantee that every environmental outcome will be achieved in every season or on every acre."
  },
  {
   "t": "h",
   "x": "7. User Eligibility and Information"
  },
  {
   "t": "p",
   "x": "Users must provide accurate, current and complete information when creating an Account, making a purchase, subscribing to a Farming Plan or entering into a Lease."
  },
  {
   "t": "p",
   "x": "You are responsible for ensuring that information provided to Boldstone, including your name, contact details, billing information and identification information where required, remains accurate."
  },
  {
   "t": "p",
   "x": "Where a Service or Lease requires identification, verification or additional documentation, Boldstone may request such information before confirming the transaction."
  },
  {
   "t": "p",
   "x": "Boldstone reserves the right to decline or suspend a transaction where information provided is materially inaccurate, incomplete, fraudulent or cannot reasonably be verified."
  },
  {
   "t": "h",
   "x": "8. Payments"
  },
  {
   "t": "p",
   "x": "Payments for Services may be made using the payment methods displayed on the Website, which may include credit cards, debit cards and other electronic payment methods supported by Boldstone's payment processors."
  },
  {
   "t": "p",
   "x": "You authorise Boldstone and/or its designated payment processor to charge the applicable amount for the Service, Subscription or Farming Plan selected by you."
  },
  {
   "t": "p",
   "x": "Prices displayed on the Website will be stated in the applicable currency and may be subject to applicable taxes, transaction charges, bank charges or other costs where expressly stated."
  },
  {
   "t": "p",
   "x": "Where payments are processed by a third-party payment provider, the processing of payment information may also be subject to that provider's terms and privacy policy."
  },
  {
   "t": "p",
   "x": "Electronic transactions and electronic records used through the Website are subject to applicable Ugandan laws governing electronic transactions and electronic signatures."
  },
  {
   "t": "h",
   "x": "9. Invoices and Receipts"
  },
  {
   "t": "p",
   "x": "Where applicable, Boldstone will provide an electronic invoice, receipt or payment confirmation for payments made through the Website."
  },
  {
   "t": "p",
   "x": "Users are responsible for providing accurate billing information required for invoicing."
  },
  {
   "t": "p",
   "x": "An invoice or payment receipt confirms the relevant payment transaction but does not, by itself, constitute a land title, Lease or evidence of ownership of the Farm."
  },
  {
   "t": "h",
   "x": "10. Cancellation, Suspension and Termination"
  },
  {
   "t": "p",
   "x": "The cancellation and refund rights applicable to a Farming Plan or Subscription shall be those stated in the applicable Subscription Terms, checkout page, refund policy or Lease."
  },
  {
   "t": "p",
   "x": "Where a User fails to make a required payment, Boldstone may suspend or terminate the relevant Services in accordance with the applicable agreement."
  },
  {
   "t": "p",
   "x": "Termination of a Website Account does not automatically terminate an existing Lease or other contractual arrangement unless the applicable agreement expressly provides otherwise."
  },
  {
   "t": "p",
   "x": "Where a User has entered into a separate Lease, termination, surrender or expiry of that Lease shall be governed by the terms of the Lease and applicable Ugandan law."
  },
  {
   "t": "h",
   "x": "11. Agricultural and Market Risk"
  },
  {
   "t": "p",
   "x": "Users acknowledge that agriculture is subject to risks that cannot be fully controlled by Boldstone."
  },
  {
   "t": "p",
   "x": "These risks may include drought, excessive rainfall, flooding, pests, diseases, fire, extreme temperatures, climate variability, natural disasters, changes in agricultural regulations, labour disruptions, input shortages and other events beyond Boldstone's reasonable control."
  },
  {
   "t": "p",
   "x": "Coffee prices may also fluctuate due to local and international market conditions, exchange rates, supply and demand and other factors."
  },
  {
   "t": "p",
   "x": "Accordingly, Boldstone does not guarantee that a User will receive a specific harvest volume, revenue, profit, return on investment or coffee price."
  },
  {
   "t": "p",
   "x": "Nothing on this Website constitutes a promise or representation of guaranteed financial returns."
  },
  {
   "t": "h",
   "x": "12. Website Content and Information"
  },
  {
   "t": "p",
   "x": "Boldstone seeks to ensure that information published on the Website is accurate and current. However, agricultural, pricing, operational and other information may change from time to time."
  },
  {
   "t": "p",
   "x": "Information concerning projected yields, timelines, savings, agricultural performance or other estimates is provided for informational purposes and should not be treated as a guarantee."
  },
  {
   "t": "p",
   "x": "Maps, photographs, illustrations and farm-development plans may be representative and may not accurately depict the exact condition or location of every individual acre at every point in time."
  },
  {
   "t": "h",
   "x": "13. Intellectual Property"
  },
  {
   "t": "p",
   "x": "Unless otherwise stated, all Content appearing on the Website, including Boldstone's name, logo, trademarks, photographs, graphics, text, software, designs, farm maps and other materials, is owned by or licensed to Boldstone."
  },
  {
   "t": "p",
   "x": "You may access and use the Website for personal or legitimate business purposes in accordance with these Terms."
  },
  {
   "t": "p",
   "x": "You may not reproduce, modify, distribute, publish, sell, licence or commercially exploit Boldstone's Content without our prior written permission."
  },
  {
   "t": "p",
   "x": "Nothing in these Terms grants you ownership of Boldstone's intellectual property."
  },
  {
   "t": "h",
   "x": "14. User Conduct"
  },
  {
   "t": "p",
   "x": "You agree to use the Website and Services only for lawful purposes."
  },
  {
   "t": "p",
   "x": "You must not:"
  },
  {
   "t": "p",
   "x": "a. use the Website for fraudulent, unlawful or unauthorised purposes;"
  },
  {
   "t": "p",
   "x": "b. attempt to gain unauthorised access to the Website, Accounts, systems or databases;"
  },
  {
   "t": "p",
   "x": "c. interfere with the security, operation or availability of the Website;"
  },
  {
   "t": "p",
   "x": "d. introduce malicious code, viruses or other harmful material;"
  },
  {
   "t": "p",
   "x": "e. impersonate another person or provide false information;"
  },
  {
   "t": "p",
   "x": "f. misuse payment systems or attempt to conduct fraudulent transactions; or"
  },
  {
   "t": "p",
   "x": "g. use the Website or its Content in a manner that infringes the rights of Boldstone or any third party."
  },
  {
   "t": "h",
   "x": "15. Third-Party Services and Links"
  },
  {
   "t": "p",
   "x": "The Website may contain links to third-party websites, payment providers, mapping services, financial institutions or other external services."
  },
  {
   "t": "p",
   "x": "These links are provided for convenience and do not necessarily constitute an endorsement by Boldstone."
  },
  {
   "t": "p",
   "x": "Boldstone is not responsible for the availability, content, security, privacy practices or performance of third-party websites or services."
  },
  {
   "t": "p",
   "x": "Your use of third-party services may be subject to additional terms imposed by the relevant provider."
  },
  {
   "t": "h",
   "x": "16. Privacy and Personal Data"
  },
  {
   "t": "p",
   "x": "Boldstone may collect and process personal information necessary to provide the Website and Services, process payments, manage subscriptions, communicate with Users, verify identity, provide customer support and comply with applicable legal obligations."
  },
  {
   "t": "p",
   "x": "Boldstone will process personal data in accordance with its Privacy Policy and applicable Ugandan data-protection laws, including the Data Protection and Privacy Act, 2019."
  },
  {
   "t": "p",
   "x": "Users should review the Privacy Policy to understand how their personal information is collected, used, stored and disclosed."
  },
  {
   "t": "h",
   "x": "17. Communications"
  },
  {
   "t": "p",
   "x": "By creating an Account or purchasing a Service, you may receive communications from Boldstone relating to your Account, payments, subscription, Farm, agricultural activities, service updates and other matters relevant to your relationship with Boldstone."
  },
  {
   "t": "p",
   "x": "Where legally required, marketing communications will be subject to applicable consent and opt-out requirements."
  },
  {
   "t": "p",
   "x": "You may contact Boldstone to update your communication preferences."
  },
  {
   "t": "h",
   "x": "18. Disclaimer of Warranties"
  },
  {
   "t": "p",
   "x": "The Website and its Content are provided on an \"as is\" and \"as available\" basis to the extent permitted by applicable law."
  },
  {
   "t": "p",
   "x": "Boldstone does not warrant that the Website will always be available, uninterrupted, secure or free from errors."
  },
  {
   "t": "p",
   "x": "Boldstone does not warrant that agricultural activities will produce a particular yield, harvest, revenue, profit or financial return."
  },
  {
   "t": "p",
   "x": "Nothing in these Terms excludes or limits any liability that cannot lawfully be excluded or limited under applicable law."
  },
  {
   "t": "h",
   "x": "19. Limitation of Liability"
  },
  {
   "t": "p",
   "x": "To the maximum extent permitted by applicable law, Boldstone shall not be liable for indirect, incidental, special, consequential or punitive loss arising from your use of the Website or Services, including loss of profits, loss of business opportunity or loss of anticipated agricultural production."
  },
  {
   "t": "p",
   "x": "Boldstone's liability in relation to a particular Service shall, to the extent permitted by law, be limited to the amount paid by the User for the relevant Service giving rise to the claim."
  },
  {
   "t": "p",
   "x": "This limitation does not apply to liability that cannot lawfully be limited or excluded under applicable Ugandan law."
  },
  {
   "t": "h",
   "x": "20. Force Majeure"
  },
  {
   "t": "p",
   "x": "Boldstone shall not be responsible for delay, interruption or failure to perform its obligations where such delay or failure results from circumstances beyond its reasonable control."
  },
  {
   "t": "p",
   "x": "Such circumstances may include natural disasters, extreme weather, drought, flooding, fire, epidemic or pandemic events, war, civil unrest, government action, changes in law, labour disputes, utility failures, infrastructure failures or other events beyond reasonable control."
  },
  {
   "t": "p",
   "x": "Where reasonably practicable, Boldstone will notify affected Users and take reasonable steps to mitigate the impact."
  },
  {
   "t": "h",
   "x": "21. Changes to the Website and Services"
  },
  {
   "t": "p",
   "x": "Boldstone may modify, suspend or discontinue any part of the Website or Services where reasonably necessary, including for operational, technical, legal or commercial reasons."
  },
  {
   "t": "p",
   "x": "Where a change materially affects an existing contractual arrangement, the applicable Lease, Subscription Terms or other agreement shall govern the rights of the parties."
  },
  {
   "t": "h",
   "x": "22. Changes to These Terms"
  },
  {
   "t": "p",
   "x": "Boldstone may amend these Terms from time to time."
  },
  {
   "t": "p",
   "x": "The updated Terms will be published on the Website together with the effective date."
  },
  {
   "t": "p",
   "x": "Your continued use of the Website after updated Terms have been published constitutes acceptance of the revised Terms, except where applicable law requires a different form of notice or consent."
  },
  {
   "t": "h",
   "x": "23. Governing Law and Dispute Resolution"
  },
  {
   "t": "p",
   "x": "These Terms shall be governed by and construed in accordance with the laws of the Republic of Uganda."
  },
  {
   "t": "p",
   "x": "The parties shall endeavour to resolve any dispute arising from these Terms through good-faith negotiation before commencing formal proceedings."
  },
  {
   "t": "p",
   "x": "Where a dispute cannot be resolved amicably, it shall be submitted to the courts of competent jurisdiction in Uganda, unless the applicable Lease or other written agreement provides for an alternative dispute-resolution mechanism."
  },
  {
   "t": "p",
   "x": "Nothing in this clause prevents a party from seeking urgent or interim relief where legally available."
  },
  {
   "t": "h",
   "x": "24. Severability"
  },
  {
   "t": "p",
   "x": "If any provision of these Terms is determined to be invalid, unlawful or unenforceable, that provision shall be modified or severed to the extent necessary, and the remaining provisions shall continue in full force and effect."
  },
  {
   "t": "h",
   "x": "25. Entire Agreement"
  },
  {
   "t": "p",
   "x": "These Terms, together with the applicable Lease, Subscription Terms, Privacy Policy, Refund Policy and any other agreement expressly incorporated by reference, constitute the agreement governing your use of the Website and Services."
  },
  {
   "t": "p",
   "x": "Where there is a conflict between these Terms and a specific written Lease or Service Agreement, the specific agreement shall prevail in relation to the subject matter of that agreement."
  },
  {
   "t": "h",
   "x": "26. Contact Us"
  },
  {
   "t": "p",
   "x": "If you have questions regarding these Terms, your Subscription, Lease or Services, please contact:"
  },
  {
   "t": "sub",
   "x": "Boldstone Property Investments LLC"
  },
  {
   "t": "sub",
   "x": "Fort Portal, Uganda"
  },
  {
   "t": "p",
   "x": "Email:"
  },
  {
   "t": "sub",
   "x": "boldstone.investments@gmail.com"
  },
  {
   "t": "p",
   "x": "Website:"
  },
  {
   "t": "sub",
   "x": "https://www.boldstoneinvestments.com"
  },
  {
   "t": "p",
   "x": "By accessing or using the Website, creating an Account, subscribing to a Farming Plan or purchasing Services, you acknowledge that you have read, understood and agree to these Terms of Use."
  }
 ]
};
