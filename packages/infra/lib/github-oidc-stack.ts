import * as cdk from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';

export interface GitHubOidcStackProps extends cdk.StackProps {
  /** GitHub "owner/repo" allowed to deploy. */
  repository?: string;
  /** Only workflow runs on this branch may assume the deploy role. */
  branch?: string;
  /** CDK bootstrap qualifier (the default unless `cdk bootstrap --qualifier` was used). */
  bootstrapQualifier?: string;
}

/**
 * GitHub Actions OIDC provider and the role the Deploy workflow assumes.
 *
 * Deployed by hand with admin credentials, never by CI: see packages/infra/README.md.
 * The construct IDs 'GitHubProvider' and 'GitHubDeployRole' must not change, or
 * CloudFormation would replace the live provider and role instead of updating them.
 * The provider is account-wide (one per URL), so other repos' roles may rely on it.
 */
export class GitHubOidcStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: GitHubOidcStackProps = {}) {
    super(scope, id, props);

    const repository = props.repository ?? 'andysturrock/bingo';
    const branch = props.branch ?? 'main';
    const qualifier = props.bootstrapQualifier ?? 'hnb659fds';

    const provider = new iam.OpenIdConnectProvider(this, 'GitHubProvider', {
      url: 'https://token.actions.githubusercontent.com',
      clientIds: ['sts.amazonaws.com'],
    });

    const deployRole = new iam.Role(this, 'GitHubDeployRole', {
      // Exact match: only pushes to (and manual runs on) the deploy branch get a token
      // that satisfies this, not other branches, tags, pull requests or environments.
      assumedBy: new iam.WebIdentityPrincipal(provider.openIdConnectProviderArn, {
        StringEquals: {
          'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
          'token.actions.githubusercontent.com:sub': `repo:${repository}:ref:refs/heads/${branch}`,
        },
      }),
      description: `Assumed by GitHub Actions on ${repository} ${branch} to run cdk deploy`,
    });

    // `cdk deploy` does its work through the CDK bootstrap roles (deploy, file
    // publishing, image publishing, lookup) in each region it deploys to; it needs
    // no other permissions of its own.
    deployRole.addToPolicy(new iam.PolicyStatement({
      sid: 'AssumeCdkBootstrapRoles',
      actions: ['sts:AssumeRole', 'sts:TagSession'],
      resources: [`arn:${cdk.Aws.PARTITION}:iam::${cdk.Aws.ACCOUNT_ID}:role/cdk-${qualifier}-*-role-${cdk.Aws.ACCOUNT_ID}-*`],
    }));

    // Output ID and description match the live stack (deployed from uncommitted code).
    new cdk.CfnOutput(this, 'CDKDEPLOYROLEARN', {
      description: 'The ARN of the role to put in GitHub Secrets',
      value: deployRole.roleArn,
    });
  }
}
