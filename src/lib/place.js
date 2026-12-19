export function placeOnly(place) {
  if (!place?.geocoded) return null;
  const { resolvedLocation, state, latitude, longitude, district } = place;
  return {
    resolvedLocation,
    state,
    latitude,
    longitude,
    district:
      district ||
      (resolvedLocation.split(',').length >= 3 && resolvedLocation.split(',')[1].trim()) ||
      '',
    geocoded: true,
  };
}
export function remember(place) {
  try {
    sessionStorage.setItem('crop-sathi-town', JSON.stringify(placeOnly(place)));
  } catch {
    /* optional session state */
  }
}
export function previous() {
  try {
    return placeOnly(JSON.parse(sessionStorage.getItem('crop-sathi-town')));
  } catch {
    return null;
  }
}
