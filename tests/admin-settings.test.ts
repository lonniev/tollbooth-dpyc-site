import assert from 'node:assert/strict';
import test from 'node:test';
import { adminSettingFor, settingByPath } from '../src/admin/registry.ts';

test('settingByPath matches the mail editor with or without a trailing slash', () => {
  assert.equal(settingByPath('/admin/mail')?.id, 'mail');
  assert.equal(settingByPath('/admin/mail/')?.id, 'mail');
  assert.equal(settingByPath('/admin'), undefined);
  assert.equal(settingByPath('/admin/missing'), undefined);
});

test('the only setting is what /admin itself edits', () => {
  assert.equal(adminSettingFor('/admin')?.id, 'mail');
  assert.equal(adminSettingFor('/admin/')?.id, 'mail');
  assert.equal(adminSettingFor('/admin/mail/')?.id, 'mail');
});
