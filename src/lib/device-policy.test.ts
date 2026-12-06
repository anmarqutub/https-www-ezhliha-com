import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { MAX_APPROVED_DEVICES, summarizeDevices } from './device-policy';
test('customer device allowance is three devices', () => {
  assert.equal(MAX_APPROVED_DEVICES, 3);
});
test('four different devices and addresses are reported as 4 and 4', () => {
  assert.deepEqual(summarizeDevices([
    {device_sid:'sid:one', ip:'192.0.2.1'}, {device_sid:'sid:two', ip:'192.0.2.2'},
    {device_sid:'sid:three', ip:'192.0.2.3'}, {device_sid:'sid:four', ip:'192.0.2.4'},
  ]), {deviceCount:4,addressCount:4});
});
test('devices sharing one network count separately, unknown addresses are not invented', () => {
  assert.deepEqual(summarizeDevices([
    {device_sid:'sid:one', ip:'192.0.2.1'}, {device_sid:'sid:two', ip:'192.0.2.1'},
    {device_sid:'sid:three', ip:null}, {device_sid:'ip:legacy', ip:'192.0.2.2'},
  ]), {deviceCount:3,addressCount:1});
});
