# Deploying PingBoard on AWS (EC2 + RDS + S3 + IAM)

```
Internet ──HTTPS──> EC2 (Ubuntu 24.04)
                     ├─ nginx  :80/:443  (Let's Encrypt certificate)
                     └─ PingBoard (Next.js + background scheduler) :3000, run by systemd
                           ├──TLS──> RDS MySQL 8   (private: only reachable from EC2)
                           └──IAM role──> S3 bucket (logos + nightly backups, private)
```

One EC2 instance runs everything, including the 15-second uptime checks, so keep exactly
**one** instance (the scheduler isn't multi-instance safe yet).

Order: **1 S3 → 2 IAM role → 3 Security groups → 4 RDS → 5 EC2 → 6 Elastic IP → 7 Server setup →
8 HTTPS → 9 OAuth callbacks → 10 Updates.** Use the same AWS region for everything.

---

## 1. S3 bucket
1. S3 → **Create bucket**, e.g. `pingboard-yourname-prod` (globally unique name).
2. Keep **Block all public access: ON**, keep default encryption (SSE-S3). Create.

## 2. IAM role for the EC2 server (no access keys on the server)
1. IAM → Policies → **Create policy** → JSON → paste `deploy/iam/ec2-app-role-policy.json`,
   replace `YOUR_BUCKET_NAME` (2 places) → name it `PingBoardS3Access`.
2. IAM → Roles → **Create role** → Trusted entity: **AWS service → EC2** → attach `PingBoardS3Access`
   → name it `PingBoardEC2Role`.

The app's AWS SDK picks the role up automatically; leave `AWS_ACCESS_KEY_ID` out of the server env.

## 3. Security groups (VPC → Security groups)
| Name | Inbound rules |
|---|---|
| `pingboard-web` | HTTP 80 from `0.0.0.0/0` · HTTPS 443 from `0.0.0.0/0` · SSH 22 from **My IP only** |
| `pingboard-db` | MySQL/Aurora 3306 from **source = `pingboard-web`** (the security group, not an IP) |

## 4. RDS MySQL
1. RDS → **Create database** → Standard create → **MySQL 8.0** → Template **Free tier**.
2. DB instance identifier `pingboard-db`; master username e.g. `admin`; set a strong password (save it in a password manager).
3. Instance `db.t4g.micro`, storage 20 GB.
4. Connectivity: **Public access: No**; VPC security group: **`pingboard-db`** (remove `default`).
5. Additional configuration → **Initial database name: `pingboard`**. Keep automated backups on. Create.
6. When it's *Available*, copy the **Endpoint** (…rds.amazonaws.com) for step 7.

## 5. EC2 instance
1. EC2 → **Launch instance** → **Ubuntu Server 24.04 LTS**.
2. Type: `t3.small` (2 GB RAM, recommended) or `t3.micro` (free tier, 1 GB; the setup script adds swap).
3. Key pair: create one, download the `.pem` (needed for SSH).
4. Network: security group **`pingboard-web`**.
5. Advanced details → **IAM instance profile: `PingBoardEC2Role`** · **Metadata version: V2 only**.
6. Storage 20 GB. Launch.

## 6. Elastic IP (so the address never changes)
EC2 → Elastic IPs → **Allocate** → **Associate** with the instance. Note the IP, e.g. `3.120.45.6`.

No domain yet? Your hostname is the IP with dashes + `.sslip.io`, e.g. **`3-120-45-6.sslip.io`**
(it resolves to your IP automatically and works with HTTPS). Use it as `YOUR_HOSTNAME` below.

## 7. Server setup
From your PC (PowerShell), connect:
```powershell
ssh -i C:\path\to\your-key.pem ubuntu@3.120.45.6
```
On the server:
```bash
curl -fsSL -o setup.sh https://raw.githubusercontent.com/kirupakaransumugan-lab/nokki/main/deploy/ec2/setup.sh
bash setup.sh https://github.com/kirupakaransumugan-lab/nokki.git
```
> Private repository? Create a GitHub **deploy key** (read-only) or clone with a fine-grained token instead.

The script stops and asks you to fill the env file:
```bash
sudo nano /etc/pingboard/pingboard.env
```
Fill every value (RDS endpoint + password, **new** `AUTH_SECRET` and `TOKEN_ENCRYPTION_KEY`,
`AUTH_URL=https://YOUR_HOSTNAME`, `AWS_REGION`, `S3_BUCKET`, OAuth keys). Save, then:
```bash
bash /opt/pingboard/deploy/ec2/update.sh
```
This installs, builds, **creates the tables in RDS** (`db:deploy`), starts the service and checks
`/api/health`.

## 8. nginx + HTTPS
```bash
sudo sed "s/YOUR_HOSTNAME/3-120-45-6.sslip.io/" /opt/pingboard/deploy/ec2/nginx-pingboard.conf | sudo tee /etc/nginx/sites-available/pingboard
sudo ln -sf /etc/nginx/sites-available/pingboard /etc/nginx/sites-enabled/pingboard
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d 3-120-45-6.sslip.io --redirect -m you@example.com --agree-tos -n
```
Open `https://3-120-45-6.sslip.io` 🎉. Certbot renews the certificate automatically.

## 9. OAuth callback URLs (production)
- **Google Cloud** → your OAuth client → add origin `https://YOUR_HOSTNAME` and redirect
  `https://YOUR_HOSTNAME/api/auth/callback/google`.
- **GitHub** → OAuth App → callback `https://YOUR_HOSTNAME/api/auth/callback/github`
  (one callback per OAuth App: create a second "PingBoard (prod)" app to keep local login working).

## 10. Updating after you push new code
```bash
ssh -i C:\path\to\your-key.pem ubuntu@3.120.45.6
bash /opt/pingboard/deploy/ec2/update.sh
```

## Useful commands
| What | Command |
|---|---|
| App logs (live) | `sudo journalctl -u pingboard -f` |
| Restart app | `sudo systemctl restart pingboard` |
| Health | `curl -s http://127.0.0.1:3000/api/health` |
| Make yourself admin | connect with `mysql` client to RDS → `UPDATE users SET role='admin' WHERE email='...';` |

## Adding a real domain later
Point an **A record** for your domain at the Elastic IP, update `server_name` in nginx,
run `sudo certbot --nginx -d yourdomain.com --redirect`, change `AUTH_URL`, add the new OAuth
callback URLs, then `sudo systemctl restart pingboard`.

## Costs (approx., after free tier)
EC2 t3.small ≈ $15/mo · RDS db.t4g.micro ≈ $13/mo (free for 12 months on new accounts) · S3 + data transfer: cents ·
public IPv4 / Elastic IP ≈ $3.6/mo. Set an **AWS Budget alert** (Billing → Budgets) so there are no surprises.
