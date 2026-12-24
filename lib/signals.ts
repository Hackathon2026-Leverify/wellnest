/** SIMULATED data. Nothing on the person's computer is read. A future desktop companion would supply this shape. */
export interface Signal {
  id: string;
  label: string;
  unit: string;
  week: number[];
  observed: string;
  readings: string[];
  activityId: string;
}
export const SIGNAL_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export const SIGNALS: Signal[] = [
  { id: "sessions", label: "Longest session", unit: "min", week: [95, 140, 110, 155, 80], observed: "The longest stretch without a pause was 155 minutes, on Thursday.", readings: ["Deep, enjoyable focus", "Back-to-back meetings", "A deadline that left no room"], activityId: "stand-reset" },
  { id: "breaks", label: "Breaks taken", unit: "breaks", week: [5, 2, 4, 2, 6], observed: "Breaks ranged from two to six a day, with the fewest on Tuesday and Thursday.", readings: ["Meetings filled the gaps", "Breaks happened but the computer stayed active"], activityId: "one-thing" },
  { id: "switching", label: "App switches", unit: "per hour", week: [28, 41, 33, 46, 25], observed: "App switching peaked at 46 an hour on Thursday.", readings: ["A task that needs several tools", "Lots of incoming messages", "Looking for something"], activityId: "notification-trim" },
  { id: "hours", label: "Outside your hours", unit: "min", week: [0, 35, 10, 50, 0], observed: "There were 95 minutes of activity outside configured hours, across three evenings.", readings: ["Choosing to work flexibly", "Working with another time zone", "Personal use of the same computer"], activityId: "shutdown" },
];
