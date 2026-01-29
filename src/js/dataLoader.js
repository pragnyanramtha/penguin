import { parseTimestamp } from './utils.js';

/**
 * Loads and parses penguin tracking data from CSV
 */
export async function loadData(path) {
    try {
        const response = await fetch(path);
        const csvText = await response.text();
        return parseCSV(csvText);
    } catch (error) {
        console.error('Failed to load data:', error);
        throw error;
    }
}

function parseCSV(csvText) {
    const lines = csvText.trim().split('\n');
    const penguinData = {};
    const timestampSet = new Set();

    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',');
        if (values.length < 9) continue;

        const record = {
            birdId: values[0].trim(),
            sex: values[1].trim(),
            age: values[2].trim(),
            breedStage: values[3].trim(),
            date: values[4].trim(),
            time: values[5].trim(),
            lat: parseFloat(values[6]),
            lng: parseFloat(values[7]),
            quality: parseInt(values[8]),
        };

        const timestamp = parseTimestamp(record.date, record.time);

        if (!penguinData[record.birdId]) {
            penguinData[record.birdId] = {
                id: record.birdId,
                sex: record.sex,
                age: record.age,
                breedStage: record.breedStage,
                positions: [],
            };
        }

        penguinData[record.birdId].positions.push({
            lat: record.lat,
            lng: record.lng,
            timestamp: timestamp,
            quality: record.quality,
        });

        timestampSet.add(timestamp);
    }

    const allTimestamps = Array.from(timestampSet).sort((a, b) => a - b);

    for (const penguin of Object.values(penguinData)) {
        penguin.positions.sort((a, b) => a.timestamp - b.timestamp);
    }

    return { penguinData, allTimestamps, totalPoints: lines.length - 1 };
}
