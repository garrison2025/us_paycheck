import test from 'node:test';
import assert from 'node:assert/strict';
import { recoveryPlan, isTrustedPreviewUrl } from './recovery.mjs';
const now = Date.parse('2027-01-05T00:00:00Z');
const rules = {verifiedAt:'2027-01-01',freshUntil:'2027-01-15',releaseId:'prior',disabledScopes:[]};
const state = {live:'new',attempted:'new',previous:{id:'old',environment:'production',latest_stage:{status:'success'}},approved:'old',rules,now};
test('M13 only previously approved production rolls back',()=>{
  assert.equal(recoveryPlan(state),'rollback');
  assert.equal(recoveryPlan({...state,live:'newer'}),'stop');
  assert.equal(recoveryPlan({...state,approved:null}),'pause');
});
test('M14 expired, disabled and unverifiable releases stay offline',()=>{
  for (const value of [null,{...rules,disabledScopes:[{}]},{...rules,freshUntil:'2027-01-05'},
    {...rules,localFreshUntil:{VA:'2027-01-02'}}]) {
    assert.equal(recoveryPlan({...state,rules:value}),'pause');
  }
});
test('isTrustedPreviewUrl honors randomized Cloudflare Pages project subdomain',()=>{
  assert.equal(
    isTrustedPreviewUrl('https://a1b2c3d4.us-paycheck-2qj.pages.dev', 'us-paycheck', 'us-paycheck-2qj.pages.dev'),
    true
  );
  assert.equal(
    isTrustedPreviewUrl('https://us-paycheck-2qj.pages.dev', 'us-paycheck', 'us-paycheck-2qj.pages.dev'),
    true
  );
  assert.equal(
    isTrustedPreviewUrl('https://evil.example.com', 'us-paycheck', 'us-paycheck-2qj.pages.dev'),
    false
  );
  assert.equal(
    isTrustedPreviewUrl('http://a1b2c3d4.us-paycheck-2qj.pages.dev', 'us-paycheck', 'us-paycheck-2qj.pages.dev'),
    false
  );
});
