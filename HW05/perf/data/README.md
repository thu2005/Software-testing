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

The JMeter plan builds the request code as `${run_id}${couponSuffix}` after reading the CSV
row. `run_id` is unique per execution, so an interrupted earlier run cannot collide with a later run. Configure the
CSV Data Set with `recycle=false`, `stopThread=true`, and `shareMode.all`.

After M2 calibration, the file contains 25,000 unique rows. This exceeds the modeled
worst case across Load, Stress and Spike plus a 20% safety margin (Stress requires about
22,074 rows with the measured stage throughputs). Regenerate it if later workload
parameters increase the required iteration count:

```powershell
& perf/scripts/gen-coupon-data.ps1 -Count <required-row-count>
```

Credentials and JWTs are deliberately excluded from committed CSV files. The seeded admin
credentials are supplied at execution time and tokens are extracted from the login response.
