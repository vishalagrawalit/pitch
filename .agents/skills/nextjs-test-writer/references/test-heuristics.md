# Test Heuristics

- Inputs: empty, null/undefined, min/max, wrong type (when allowed), large payloads.
- Async: resolve, reject, timeout/slow path; ensure promises settle before assertions.
- Numbers: rounding, floating precision, negative, zero.
- Collections: duplicates, sorted/unsorted, missing keys.
- Dates: timezone boundaries, DST changes, future/past cutoffs.
- State: idempotency, immutability vs mutation, side-effect ordering.
- Errors: custom error messages/codes, retries, fallback branches.
- Feature flags/config: default vs overridden values.
