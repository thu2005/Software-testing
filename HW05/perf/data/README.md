# Coupon performance data

`coupons.csv` has one row per workflow iteration:

| Column | Meaning |
|---|---|
| `couponSuffix` | Zero-padded unique suffix consumed once per iteration |
| `type` | `percent` or `fixed` |
| `discountValue` | Positive discount value |
| `minOrderAmount` | Non-negative minimum order amount |
| `expiredAt` | Future ISO date (`yyyy-MM-dd`) |
| `maxUsesPerUser` | Integer greater than or equal to 1 |

The JMeter plan will build the request code as `${runId}${couponSuffix}`. `runId` is unique
per execution, so an interrupted earlier run cannot collide with a later run. Configure the
CSV Data Set with `recycle=false`, `stopThread=true`, and `shareMode.all`.

Regenerate the file after calibration so it has at least the estimated iterations of the
longest scenario plus a 20% safety margin:

```powershell
& perf/scripts/gen-coupon-data.ps1 -Count <required-row-count>
```

Credentials and JWTs are deliberately excluded from committed CSV files. The seeded admin
credentials are supplied at execution time and tokens are extracted from the login response.
