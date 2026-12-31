#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { CertificateStack } from '../lib/certificate-stack';
import { GitHubOidcStack } from '../lib/github-oidc-stack';
import { InfraStack } from '../lib/infra-stack';

const app = new cdk.App();

const domainName = app.node.tryGetContext('domainName');
if (!domainName) {
  throw new Error('Please provide "domainName" via context, e.g., -c domainName=DOMAIN_NAME_PLACEHOLDER');
}

const account = process.env.CDK_DEFAULT_ACCOUNT || app.node.tryGetContext('account');
const region = process.env.CDK_DEFAULT_REGION || app.node.tryGetContext('region');
const certRegion = app.node.tryGetContext('certRegion') || 'us-east-1';

new CertificateStack(app, 'BingoCertificateStack', {
  env: { account, region: certRegion },
  domainName,
});

new InfraStack(app, 'BingoInfraStack', {
  env: { account, region },
  domainName,
});

// GitHub Actions deploy role. CI deploys only the two stacks above, by name; this one
// is deployed by hand with admin credentials (see README.md). Its region is pinned to
// where the live stack already is, so a different default region cannot create a
// second copy.
new GitHubOidcStack(app, 'BingoGitHubOidcStack', {
  env: { account, region: app.node.tryGetContext('oidcRegion') || 'eu-west-2' },
});
