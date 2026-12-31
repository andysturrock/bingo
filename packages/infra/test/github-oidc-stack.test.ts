import * as cdk from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { GitHubOidcStack } from '../lib/github-oidc-stack';

const synth = () => {
  const app = new cdk.App();
  const stack = new GitHubOidcStack(app, 'TestOidcStack', {
    env: { account: '123456789012', region: 'eu-west-2' },
  });
  return { stack, template: Template.fromStack(stack) };
};

test('creates the GitHub OIDC provider', () => {
  synth().template.hasResourceProperties('Custom::AWSCDKOpenIdConnectProvider', {
    Url: 'https://token.actions.githubusercontent.com',
    ClientIDList: ['sts.amazonaws.com'],
  });
});

test('deploy role trusts only the main branch of andysturrock/bingo, exactly', () => {
  synth().template.hasResourceProperties('AWS::IAM::Role', {
    AssumeRolePolicyDocument: {
      Statement: [
        {
          Action: 'sts:AssumeRoleWithWebIdentity',
          Effect: 'Allow',
          Principal: { Federated: { Ref: 'GitHubProviderDD1D07DF' } },
          Condition: {
            StringEquals: {
              'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
              'token.actions.githubusercontent.com:sub': 'repo:andysturrock/bingo:ref:refs/heads/main',
            },
          },
        },
      ],
    },
  });
});

test('deploy role has no managed policies (no AdministratorAccess)', () => {
  const roles = synth().template.findResources('AWS::IAM::Role', {
    Properties: { AssumeRolePolicyDocument: { Statement: [{ Action: 'sts:AssumeRoleWithWebIdentity' }] } },
  });
  expect(Object.keys(roles)).toEqual(['GitHubDeployRoleED73FD64']);
  expect(roles.GitHubDeployRoleED73FD64.Properties.ManagedPolicyArns).toBeUndefined();
});

test('deploy role may only assume the CDK bootstrap roles', () => {
  const { template } = synth();
  template.hasResourceProperties('AWS::IAM::Policy', {
    Roles: [{ Ref: 'GitHubDeployRoleED73FD64' }],
    PolicyDocument: {
      Statement: [
        {
          Sid: 'AssumeCdkBootstrapRoles',
          Effect: 'Allow',
          Action: ['sts:AssumeRole', 'sts:TagSession'],
          Resource: {
            'Fn::Join': ['', Match.arrayWith([Match.stringLikeRegexp(':role/cdk-hnb659fds-\\*-role-$')])],
          },
        },
      ],
    },
  });
});

test('keeps the live logical IDs so CloudFormation updates in place', () => {
  const { template } = synth();
  expect(Object.keys(template.findResources('AWS::IAM::Role'))).toContain('GitHubDeployRoleED73FD64');
  expect(Object.keys(template.findResources('Custom::AWSCDKOpenIdConnectProvider'))).toEqual(['GitHubProviderDD1D07DF']);
});
