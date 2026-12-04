export const STATUSES = ["Red", "Yellow", "Green"] as const;
export type Status = (typeof STATUSES)[number];

export const STATUS_INFO: Record<Status, { label: string; color: string }> = {
  Red: { label: "Stopped", color: "#d84b4b" },
  Yellow: { label: "Starting up / winding down", color: "#d79a16" },
  Green: { label: "Producing normally", color: "#20865b" },
};

export interface Equipment {
  id: string;
  status: Status;
}

export interface StatusChange {
  id: string;
  equipmentId: string;
  status: Status;
  time: number;
}

export interface Snapshot {
  equipment: Equipment[];
  histories: Record<string, StatusChange[]>;
}
