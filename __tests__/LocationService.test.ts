import {
  calculateDistanceKm,
  parseNominatimAddress,
} from '../src/services/locationService';

jest.mock('@react-native-community/geolocation', () => ({
  setRNConfiguration: jest.fn(),
  getCurrentPosition: jest.fn(),
  requestAuthorization: jest.fn(),
}));

describe('locationService helpers', () => {
  test('parseNominatimAddress extracts street, area, city, and postcode cleanly', () => {
    const parsed = parseNominatimAddress(
      {
        house_number: '14',
        road: 'Tower Road',
        neighbourhood: 'Qui-Si-Sana',
        town: 'Sliema',
        postcode: 'SLM 1601',
        country: 'Malta',
      },
      '14, Tower Road, Qui-Si-Sana, Sliema, SLM 1601, Malta'
    );

    expect(parsed.addressLine1).toBe('14 Tower Road');
    expect(parsed.addressLine2).toBe('Qui-Si-Sana');
    expect(parsed.city).toBe('Sliema');
    expect(parsed.postalCode).toBe('SLM 1601');
    expect(parsed.country).toBe('Malta');
    expect(parsed.displayName).toContain('14 Tower Road');
  });

  test('parseNominatimAddress falls back to display_name when road is absent', () => {
    const parsed = parseNominatimAddress(
      {
        city: 'Valletta',
      },
      'Triton Square, Valletta, Malta'
    );

    expect(parsed.addressLine1).toBe('Triton Square, Valletta');
    expect(parsed.city).toBe('Valletta');
  });

  test('calculateDistanceKm computes accurate Haversine distance', () => {
    // Sliema to Valletta is ~1.7 km across Marsamxett Harbour
    const km = calculateDistanceKm(35.9122, 14.5042, 35.8989, 14.5146);
    expect(km).toBeGreaterThan(1.4);
    expect(km).toBeLessThan(2.2);
  });
});
