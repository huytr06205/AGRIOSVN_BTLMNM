export type LogBundle = "seeding" | "input" | "activity" | "observation" | "harvest";
export type LogStatus = "done" | "pending";
export type IotScenario = "normal" | "drought" | "heatwave" | "heavy_rain";
export type ConnectionMode = "live" | "demo";
export type MetricKey = "temperature" | "soil_moisture" | "air_humidity";

export interface LandPlot {
  id: string;
  name: string;
  landType: string;
  status: string;
  notes: string;
  wkt: string;
  polygon: [number, number][];
  areaHa: number;
  center: [number, number];
}

export interface PlantTypeTerm {
  id: string;
  name: string;
  description?: string;
}

export interface PlantCrop {
  id: string;
  name: string;
  plantTypeId: string;
  plantTypeName: string;
  plotId: string;
  plotName: string;
  status: string;
  plantedAt: string;
  notes: string;
}

export interface FarmLog {
  id: string;
  bundle: LogBundle;
  name: string;
  status: LogStatus;
  timestamp: string;
  plotId: string;
  plotName: string;
  plantId: string;
  plantName: string;
  quantityValue?: number;
  quantityUnit?: string;
  notes: string;
}

export interface TelemetryPoint { timestamp: number; value: number; }

export interface DataStreamMetric {
  streamId: string;
  name: string;
  metric: MetricKey;
  label: string;
  unit: string;
  latestValue: number | null;
  latestTimestamp: number | null;
  points: TelemetryPoint[];
}

export interface SensorNode {
  sensorId: string;
  sensorName: string;
  plotId: string;
  plotName: string;
  streams: DataStreamMetric[];
}

export interface IotAlert {
  id: string;
  severity: "warning" | "critical";
  metric: MetricKey;
  plotName: string;
  sensorName: string;
  value: number;
  unit: string;
  message: string;
  timestamp: number;
}

export interface IotStatus {
  running: boolean;
  scenario: IotScenario;
  intervalSeconds: number;
  sensorCount: number;
  streamCount: number;
  lastPushAt: number | null;
  totalPushed: number;
  lastError: string | null;
}

export interface FarmSnapshot {
  plots: LandPlot[];
  plantTypes: PlantTypeTerm[];
  plants: PlantCrop[];
  logs: FarmLog[];
}

export interface ApiCredentials { username: string; password: string; }
