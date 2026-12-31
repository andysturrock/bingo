# Bingo infrastructure (AWS CDK)

| Stack | Region | Deployed by | Contents |
|---|---|---|---|
| `BingoCertificateStack` | `us-east-1` (`certRegion`) | CI (`Deploy` workflow) | Route 53 hosted zone for the domain, ACM certificate, SSM parameters |
| `BingoInfraStack` | `AWS_REGION` secret | CI (`Deploy` workflow) | S3 bucket, CloudFront distribution, DNS records, site upload |
| `BingoGitHubOidcStack` | `eu-west-2` (`oidcRegion`) | **By hand only** | GitHub Actions OIDC provider and the deploy role CI assumes |

The site is served at the domain in the `DOMAIN_NAME` repository secret (https://bingo.sturrock.org).

## How CI deploys

The `Deploy` workflow runs on every push to `main` (and can be started by hand from the
Actions tab). It installs and builds first, then exchanges its GitHub OIDC token for the
deploy role in the `CDK_DEPLOY_ROLE_ARN` secret, and runs `cdk deploy` for the first two
stacks by name.

The deploy role (`lib/github-oidc-stack.ts`):

- trusts only workflow runs on `main` of `andysturrock/bingo` (exact `sub` match), so
  other branches, tags, pull requests and forks cannot assume it;
- has no permissions except assuming the CDK bootstrap roles (`cdk-hnb659fds-*`), which
  do the actual deploy.

CloudFormation's execution role from `cdk bootstrap` still has the default
`AdministratorAccess`, so a deploy can create any resource. Narrowing that means
re-bootstrapping with `--cloudformation-execution-policies`.

## Changing the deploy role (`BingoGitHubOidcStack`)

CI never deploys this stack: the role should not be able to change its own permissions.
Deploy it by hand with admin credentials for the account, using Node.js 22 or later
(AWS CloudShell, or a local admin profile):

```bash
git clone https://github.com/andysturrock/bingo.git && cd bingo
npm ci
npm run build -w packages/web      # the app synthesizes every stack, including the site upload
cd packages/infra
npx cdk diff   BingoGitHubOidcStack -c domainName=bingo.sturrock.org   # review first
npx cdk deploy BingoGitHubOidcStack -c domainName=bingo.sturrock.org
```

In the diff, expect changes to the role and its policies only. The OIDC provider
(`GitHubProviderDD1D07DF`) and the role (`GitHubDeployRoleED73FD64`) must be updated in
place, never replaced: the provider is account-wide, and replacing the role would change
its ARN and break the `CDK_DEPLOY_ROLE_ARN` secret. Stop if the diff shows either being
replaced or destroyed.

Afterwards, run the `Deploy` workflow by hand on `main` to confirm CI can still deploy.
Started on any other branch, it should fail at "Configure AWS Credentials".

## Useful commands

* `npm run build`   compile TypeScript
* `npm run test`    run the jest unit tests (build the web app first: `npm run build -w packages/web`)
* `npx cdk synth -c domainName=example.com`   emit the CloudFormation templates
