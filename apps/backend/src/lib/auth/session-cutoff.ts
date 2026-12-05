/**
 * User.sessionsValidFrom: access tokens issued before it are refused. JWT iat is whole seconds, so tokens
 * carry their issue instant in milliseconds too (the iat_ms claim) and the comparison is exact.
 */
export function isIssuedBeforeCutoff(issuedAtMs: number, sessionsValidFrom: Date): boolean {
  return issuedAtMs < sessionsValidFrom.getTime();
}
