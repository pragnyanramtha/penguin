/**
 * Utility functions for date formatting and timestamp parsing
 */

export function parseTimestamp(dateStr, timeStr) {
    // Date format: DD/MM/YYYY or D/M/YYYY
    const dateParts = dateStr.split('/');
    const day = parseInt(dateParts[0]);
    const month = parseInt(dateParts[1]) - 1;
    const year = parseInt(dateParts[2]);

    // Time format: H:MM:SS
    const timeParts = timeStr.split(':');
    const hours = parseInt(timeParts[0]);
    const minutes = parseInt(timeParts[1]);
    const seconds = parseInt(timeParts[2] || 0);

    return new Date(year, month, day, hours, minutes, seconds).getTime();
}

export function formatDate(date) {
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatShortDate(date) {
    return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}
