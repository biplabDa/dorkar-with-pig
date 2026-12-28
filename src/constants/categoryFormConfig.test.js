import {getCategoryFormConfig} from './categoryFormConfig';

test('driver category has driver-specific labels and extra fields', () => {
  const config = getCategoryFormConfig('Driver');

  expect(config.requirementLabel).toBe('কেমন ড্রাইভার প্রয়োজন? *');
  expect(config.extraFields.map(field => field.key)).toEqual([
    'vehicleType',
    'licenseType',
    'experience',
  ]);
});

test('unknown categories receive the general requirement fields', () => {
  const config = getCategoryFormConfig('A new category');

  expect(config.requirementLabel).toBe('কী প্রয়োজন? *');
  expect(config.extraFields).toEqual([]);
});
