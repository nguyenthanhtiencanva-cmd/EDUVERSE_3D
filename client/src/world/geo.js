// Hệ tọa độ của bản đồ đảo dựng từ dữ liệu thật. 1 đơn vị cảnh = 100 m theo phương ngang.
// Trục +x là hướng Đông, trục -z là hướng Bắc.
export const GEO_EXTENT = { west: 107.76, south: 21.26, east: 108.12, north: 21.48 };
import frame from '../education/island-frame.json' with {type:'json'};
export const GEO_ORIGIN = {longitude:frame.longitude,latitude:frame.latitude};
export const ROAM_SCALE=frame.roamScale;

const UNITS_PER_KM = 1000/frame.metersPerUnit;
const KM_PER_DEGREE_LATITUDE = 110.574;
const KM_PER_DEGREE_LONGITUDE = 111.32 * Math.cos((GEO_ORIGIN.latitude * Math.PI) / 180);

export const METERS_PER_UNIT = 1000 / UNITS_PER_KM;

export function lonLatToWorld(longitude, latitude) {
  return [
    (longitude - GEO_ORIGIN.longitude) * KM_PER_DEGREE_LONGITUDE * UNITS_PER_KM,
    -(latitude - GEO_ORIGIN.latitude) * KM_PER_DEGREE_LATITUDE * UNITS_PER_KM,
  ];
}

export function worldToLonLat(x,z) {
  return [GEO_ORIGIN.longitude+x/(KM_PER_DEGREE_LONGITUDE*UNITS_PER_KM),
    GEO_ORIGIN.latitude-z/(KM_PER_DEGREE_LATITUDE*UNITS_PER_KM)];
}

const params = typeof window === 'undefined' ? new URLSearchParams() : new URLSearchParams(window.location.search);

// Mặc định dùng bản đồ dữ liệu thật; ?map=old mở sa bàn cũ để đối chiếu.
// ?map=new vẫn được hỗ trợ. Dùng ?exag=2 để đổi độ phóng đại chiều đứng (mặc định 3).
export const GEO_MAP_ENABLED = params.get('map') !== 'old';
export const VERTICAL_EXAGGERATION = Math.min(Math.max(Number(params.get('exag')) || 3, 1), 6);
