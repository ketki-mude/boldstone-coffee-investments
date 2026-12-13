/** What every admin/account server action returns to its form. */
export interface ActionResult<T = unknown> {
  ok: boolean;
  message?: string;
  data?: T;
}
