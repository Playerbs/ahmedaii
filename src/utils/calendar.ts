/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Habit } from "../types";

/**
 * Format a Date object to the iCalendar (ICS) date format (YYYYMMDDTHHMMSSZ).
 */
export function formatICSDate(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

/**
 * Generates the raw string content of an iCalendar (.ics) file
 * with all current routine tasks scheduled as sequential calendar meetings.
 */
export function generateRoutineICS(habits: Habit[]): string {
  if (habits.length === 0) return "";

  const icsLines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Sarah Companion App//Routine Exporter//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];

  const now = new Date();

  habits.forEach((habit, idx) => {
    const startOffsetHours = 8 + idx; // Stagger tasks starting at 8:00 AM
    const taskStart = new Date();
    taskStart.setHours(startOffsetHours, 0, 0, 0);
    const taskEnd = new Date(taskStart.getTime() + 45 * 60 * 1000); // 45-minute duration

    const formattedStamp = formatICSDate(now);
    const formattedStart = formatICSDate(taskStart);
    const formattedEnd = formatICSDate(taskEnd);

    icsLines.push(
      "BEGIN:VEVENT",
      `UID:habit-${habit.id}-${idx}@sarah.companion.ai`,
      `DTSTAMP:${formattedStamp}`,
      `DTSTART:${formattedStart}`,
      `DTEND:${formattedEnd}`,
      `SUMMARY:Routine: ${habit.name}`,
      `DESCRIPTION:Daily healthy routine habit category: ${habit.category || "General"}. Managed via Sarah AI Companion. Status: ${habit.completed ? "COMPLETED ✅" : "PENDING ⏰"}`,
      "STATUS:CONFIRMED",
      "SEQUENCE:0",
      "END:VEVENT"
    );
  });

  icsLines.push("END:VCALENDAR");
  return icsLines.join("\r\n");
}

/**
 * Directly downloads an .ics file of the current habits.
 */
export function downloadRoutineICS(habits: Habit[]): void {
  const content = generateRoutineICS(habits);
  if (!content) return;

  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  
  const todayStr = new Date().toISOString().split("T")[0];
  link.setAttribute("download", `daily_routine_${todayStr}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates a pre-filled Google Calendar template URL for a specific routine task.
 * Opens Google Calendar directly in a new tab with details pre-populated.
 */
export function getGoogleCalendarTemplateURL(
  habit: Habit,
  index: number
): string {
  const title = encodeURIComponent(`Routine: ${habit.name}`);
  const details = encodeURIComponent(
    `Daily healthy routine task tracked with Sarah AI Companion.\nCategory: ${
      habit.category || "General"
    }\nStatus: ${habit.completed ? "COMPLETED ✅" : "PENDING ⏰"}`
  );

  const start = new Date();
  start.setHours(8 + index, 0, 0, 0);
  const end = new Date(start.getTime() + 45 * 60 * 1000);

  const formattedStart = formatICSDate(start);
  const formattedEnd = formatICSDate(end);
  const dateInterval = `${formattedStart}/${formattedEnd}`;

  return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dateInterval}&details=${details}&sf=true&output=xml`;
}
