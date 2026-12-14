export interface Lesson {
  day: number; // 1 = Пн, 2 = Вт, 3 = Ср, 4 = Чт, 5 = Пт, 6 = Сб
  pairNumber: number;
  timeStart: string;
  timeEnd: string;
  subject: string;
  type: string;
  room: string;
  teacher: string;
  weeks: number[];
}

export interface GroupSchedule {
  id: string;
  name: string;
  lessons: Lesson[];
}
