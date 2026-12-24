import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { getAdultBmiCategory } from './bmi.js';

test('adult BMI categories use the unrounded value at each boundary', () => {
  assert.equal(getAdultBmiCategory(18.499), 'Underweight');
  assert.equal(getAdultBmiCategory(18.5), 'Healthy weight');
  assert.equal(getAdultBmiCategory(24.999), 'Healthy weight');
  assert.equal(getAdultBmiCategory(25), 'Overweight');
  assert.equal(getAdultBmiCategory(29.999), 'Overweight');
  assert.equal(getAdultBmiCategory(30), 'Obesity');
});
