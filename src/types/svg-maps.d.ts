declare module '@svg-maps/india' {
  export interface MapLocation {
    name: string;
    id: string;
    path: string;
  }
  export interface IndiaMapData {
    label: string;
    viewBox: string;
    locations: MapLocation[];
  }
  const indiaMap: IndiaMapData;
  export default indiaMap;
}
