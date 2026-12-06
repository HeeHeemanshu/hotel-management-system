export type RoomStatus = 'AVAILABLE' | 'OCCUPIED' | 'CLEANING' | 'OUT_OF_SERVICE';
export type BookingStatus = 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';
export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
export type TaskType = 'CLEANING' | 'DEEP_CLEANING' | 'MAINTENANCE' | 'INSPECTION' | 'TURNDOWN';

export const ROOM_STATUSES: RoomStatus[] = ['AVAILABLE', 'OCCUPIED', 'CLEANING', 'OUT_OF_SERVICE'];
export const BOOKING_STATUSES: BookingStatus[] = [
  'CONFIRMED',
  'CHECKED_IN',
  'CHECKED_OUT',
  'CANCELLED',
];
export const TASK_STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];
export const TASK_TYPES: TaskType[] = [
  'CLEANING',
  'DEEP_CLEANING',
  'MAINTENANCE',
  'INSPECTION',
  'TURNDOWN',
];

export interface RoomType {
  roomTypeId: number;
  typeName: string;
  description: string | null;
  baseRate: number;
  maxOccupancy: number;
  roomCount: number;
}

export interface RoomTypePayload {
  typeName: string;
  description: string | null;
  baseRate: number;
  maxOccupancy: number;
}

export interface Room {
  roomId: number;
  roomNumber: string;
  floor: number;
  roomTypeId: number;
  roomTypeName: string;
  baseRate: number;
  maxOccupancy: number;
  roomStatus: RoomStatus;
  active: boolean;
}

export interface RoomPayload {
  roomNumber: string;
  floor: number;
  roomTypeId: number;
  roomStatus: RoomStatus;
  active: boolean;
}

export interface Guest {
  guestId: number;
  guestCode: string;
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  identityType: string | null;
  identityReference: string | null;
  reservationCount: number;
}

export interface GuestPayload {
  fullName: string;
  phone: string;
  email: string | null;
  address: string | null;
  identityType: string | null;
  identityReference: string | null;
}

export interface Reservation {
  reservationId: number;
  reservationNumber: string;
  guestId: number;
  guestCode: string;
  guestName: string;
  guestPhone: string;
  roomId: number;
  roomNumber: string;
  roomTypeId: number;
  roomTypeName: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  guestCount: number;
  bookingStatus: BookingStatus;
  totalAmount: number;
  createdAt: string;
}

export interface ReservationPayload {
  guestId: number;
  roomId: number;
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
}

export interface HousekeepingTask {
  taskId: number;
  roomId: number;
  roomNumber: string;
  floor: number;
  reservationId: number | null;
  reservationNumber: string | null;
  taskDate: string;
  taskType: TaskType;
  assignedTo: string | null;
  taskStatus: TaskStatus;
  remarks: string | null;
  createdAt: string;
}

export interface HousekeepingTaskPayload {
  roomId: number;
  reservationId: number | null;
  taskDate: string;
  taskType: TaskType;
  assignedTo: string | null;
  taskStatus: TaskStatus;
  remarks: string | null;
}

export interface DashboardSummary {
  totalRooms: number;
  activeRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  cleaningRooms: number;
  outOfServiceRooms: number;
  occupancyRate: number;
  todayCheckIns: number;
  todayCheckOuts: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasksToday: number;
  arrivals: Reservation[];
  departures: Reservation[];
}

export interface ApiErrorBody {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
}
