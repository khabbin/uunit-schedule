import { Component, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GROUPS_DATA } from './schedule.data';
import { GroupSchedule, Lesson } from './schedule.model';

type ViewMode = 'today' | 'tomorrow' | 'week';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  groups: GroupSchedule[] = GROUPS_DATA;
  selectedGroupId = 'pmi-3';
  viewMode = signal<ViewMode>('today');
  
  currentRealWeek = 1;
  selectedWeek = signal<number>(1);
  isDarkTheme = signal<boolean>(false);

  dayNames: Record<number, string> = {
    1: 'Понедельник',
    2: 'Вторник',
    3: 'Среда',
    4: 'Четверг',
    5: 'Пятница',
    6: 'Суббота',
    7: 'Воскресенье'
  };

  ngOnInit(): void {
    const savedTheme = localStorage.getItem('uunit_theme');
    if (savedTheme === 'dark') {
      this.isDarkTheme.set(true);
      document.body.classList.add('dark-theme');
    }

    const savedGroup = localStorage.getItem('uunit_group');
    if (savedGroup && this.groups.some(g => g.id === savedGroup)) {
      this.selectedGroupId = savedGroup;
    }

    this.currentRealWeek = this.calculateStudyWeek(new Date());
    this.selectedWeek.set(this.currentRealWeek);
  }

  calculateStudyWeek(targetDate: Date): number {
    const year = targetDate.getMonth() < 7 ? targetDate.getFullYear() - 1 : targetDate.getFullYear();
    const septFirst = new Date(year, 8, 1);

    const dayOfWeek = septFirst.getDay() || 7;
    const firstMonday = new Date(septFirst);
    firstMonday.setDate(septFirst.getDate() - dayOfWeek + 1);
    firstMonday.setHours(0, 0, 0, 0);

    const cleanTarget = new Date(targetDate);
    cleanTarget.setHours(0, 0, 0, 0);

    const diffDays = Math.floor((cleanTarget.getTime() - firstMonday.getTime()) / (1000 * 60 * 60 * 24));
    const week = Math.floor(diffDays / 7) + 1;

    return Math.min(Math.max(week, 1), 17);
  }

  toggleTheme(): void {
    const next = !this.isDarkTheme();
    this.isDarkTheme.set(next);
    document.body.classList.toggle('dark-theme', next);
    localStorage.setItem('uunit_theme', next ? 'dark' : 'light');
  }

  onGroupChange(newId: string): void {
    this.selectedGroupId = newId;
    localStorage.setItem('uunit_group', newId);
  }

  setMode(mode: ViewMode): void {
    this.viewMode.set(mode);
    if (mode === 'today') {
      this.selectedWeek.set(this.calculateStudyWeek(new Date()));
    } else if (mode === 'tomorrow') {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      this.selectedWeek.set(this.calculateStudyWeek(tomorrow));
    }
  }

  changeWeek(delta: number): void {
    const next = this.selectedWeek() + delta;
    if (next >= 1 && next <= 17) {
      this.selectedWeek.set(next);
    }
  }

  get currentGroup(): GroupSchedule {
    return this.groups.find(g => g.id === this.selectedGroupId) || this.groups[0];
  }

  get targetDayNumber(): number {
    const date = new Date();
    if (this.viewMode() === 'tomorrow') {
      date.setDate(date.getDate() + 1);
    }
    return date.getDay() || 7;
  }

  getSingleDayLessons(): Lesson[] {
    const day = this.targetDayNumber;
    const week = this.selectedWeek();
    return this.currentGroup.lessons
      .filter(l => l.day === day && l.weeks.includes(week))
      .sort((a, b) => a.pairNumber - b.pairNumber);
  }

  getWeekDaysWithLessons(): { day: number; dayName: string; lessons: Lesson[] }[] {
    const week = this.selectedWeek();
    return [1, 2, 3, 4, 5, 6].map(day => ({
      day,
      dayName: this.dayNames[day],
      lessons: this.currentGroup.lessons
        .filter(l => l.day === day && l.weeks.includes(week))
        .sort((a, b) => a.pairNumber - b.pairNumber)
    }));
  }

  isLessonNow(lesson: Lesson): boolean {
    if (this.viewMode() !== 'today' || this.selectedWeek() !== this.currentRealWeek) {
      return false;
    }
    const now = new Date();
    const todayNum = now.getDay() || 7;
    if (lesson.day !== todayNum) return false;

    const currentMinutes = now.getHours() * 60 + now.getMinutes();
    const [startH, startM] = lesson.timeStart.split(':').map(Number);
    const [endH, endM] = lesson.timeEnd.split(':').map(Number);

    return currentMinutes >= startH * 60 + startM && currentMinutes <= endH * 60 + endM;
  }
}