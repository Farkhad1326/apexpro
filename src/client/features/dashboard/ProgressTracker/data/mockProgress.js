/* eslint-disable */
// Mock progress data for a 6‑month recomp/cut phase.
// The athlete is a 26‑year‑old male (180 cm tall) aiming to drop from 85 kg (~22 % body fat) to 76 kg (~12 % BF) while gaining strength.
// 
// Notes on the fitness logic:
// • Weight changes are not linear. Short‑term fluctuations are influenced by hydration, gut/bladder content and glycogen storage:contentReference[oaicite:0]{index=0}.  
//   Water retention from salty foods or high‑carb refeeds can mask fat loss for a few days:contentReference[oaicite:1]{index=1}.  
// • Muscle is built through progressive overload—adding weight, reps or training density over time:contentReference[oaicite:2]{index=2}.  
//   Even while body weight trends downward, strength should increase because the athlete follows a periodized program with compound lifts and adequate protein.  
// • Measurements reflect recomposition: waist circumference drops significantly as fat is lost, while chest and arm girths stay stable or increase slightly due to muscle gain.  
// • The activity heatmap is generated via a helper function to provide 365 days of realistic training data without listing each entry manually.

export const mockProgress = {
  // Current/most recent stats (as of the end of the 6‑month phase)
  currentStats: {
    date: '2026-01-20',
    weight: 76,              // kg
    bodyFat: 12,            // %
    muscleMass: 38.5,       // kg (slight increase from ~36 kg at start)
    bmi: 23.5,              // BMI = weight/height²; 76 kg at 1.8 m ≈ 23.5
    hydrationLevel: 60.2,   // % body water; improved due to better hydration habits
    metabolicAge: 24        // lower than chronological age thanks to improved fitness
  },

  // Weekly weight/body‑composition logs across ~6 months (27 entries).  
  // Note the realistic bumps: week 7 includes a glycogen/salt refeed, week 15 shows a plateau from stress‑related water retention.
  weightHistory: [
    { date: '2025-07-20', weight: 84.8, bodyFat: 21.7, muscleMass: 36.0 },
    { date: '2025-07-27', weight: 84.4, bodyFat: 21.9, muscleMass: 36.1 },
    { date: '2025-08-03', weight: 84.5, bodyFat: 21.2, muscleMass: 36.2 },
    { date: '2025-08-10', weight: 83.8, bodyFat: 20.8, muscleMass: 36.4 },
    { date: '2025-08-17', weight: 83.7, bodyFat: 20.8, muscleMass: 36.4 },
    { date: '2025-08-24', weight: 83.3, bodyFat: 20.0, muscleMass: 36.6 },
    { date: '2025-08-31', weight: 83.6, bodyFat: 19.7, muscleMass: 36.5 }, // slight spike from creatine/carbohydrate loading (glycogen + water)
    { date: '2025-09-07', weight: 82.7, bodyFat: 19.5, muscleMass: 36.7 },
    { date: '2025-09-14', weight: 82.2, bodyFat: 18.8, muscleMass: 36.7 },
    { date: '2025-09-21', weight: 82.2, bodyFat: 18.5, muscleMass: 36.9 },
    { date: '2025-09-28', weight: 81.8, bodyFat: 18.2, muscleMass: 36.9 },
    { date: '2025-10-05', weight: 81.1, bodyFat: 17.9, muscleMass: 37.0 },
    { date: '2025-10-12', weight: 80.7, bodyFat: 17.6, muscleMass: 37.1 },
    { date: '2025-10-19', weight: 80.7, bodyFat: 17.1, muscleMass: 37.2 },
    { date: '2025-10-26', weight: 80.3, bodyFat: 16.9, muscleMass: 37.4 }, // plateau: stress‑induced water retention masks fat loss
    { date: '2025-11-02', weight: 80.1, bodyFat: 16.2, muscleMass: 37.5 },
    { date: '2025-11-09', weight: 79.3, bodyFat: 15.6, muscleMass: 37.6 },
    { date: '2025-11-16', weight: 79.3, bodyFat: 15.5, muscleMass: 37.6 },
    { date: '2025-11-23', weight: 79.0, bodyFat: 14.9, muscleMass: 37.7 },
    { date: '2025-11-30', weight: 78.4, bodyFat: 15.0, muscleMass: 37.9 },
    { date: '2025-12-07', weight: 77.9, bodyFat: 14.4, muscleMass: 38.0 },
    { date: '2025-12-14', weight: 78.0, bodyFat: 13.9, muscleMass: 38.1 }, // carb refeed before intense training week causes temporary gain
    { date: '2025-12-21', weight: 77.3, bodyFat: 13.8, muscleMass: 38.1 },
    { date: '2025-12-28', weight: 76.9, bodyFat: 13.4, muscleMass: 38.3 },
    { date: '2026-01-04', weight: 76.5, bodyFat: 12.7, muscleMass: 38.3 },
    { date: '2026-01-11', weight: 76.4, bodyFat: 12.4, muscleMass: 38.3 },
    { date: '2026-01-18', weight: 76.0, bodyFat: 12.0, muscleMass: 38.5 } // final weigh‑in reaches target 76 kg and ~12 % BF
  ],

  // Monthly circumference measurements (cm).  
  // Chest/arms gain slightly from hypertrophy, waist decreases markedly as fat is lost, thighs/calf remain relatively stable.
  measurements: [
    { date: '2025-07-20', chest: 100.1, waist: 92.8, arms: 33.1, thighs: 56.2, calves: 37.9 },
    { date: '2025-08-19', chest: 100.3, waist: 90.6, arms: 33.3, thighs: 55.8, calves: 38.1 },
    { date: '2025-09-18', chest: 100.9, waist: 87.5, arms: 33.4, thighs: 55.8, calves: 38.0 },
    { date: '2025-10-18', chest: 100.8, waist: 85.3, arms: 33.7, thighs: 55.3, calves: 37.9 },
    { date: '2025-11-17', chest: 101.2, waist: 82.7, arms: 34.2, thighs: 55.3, calves: 38.0 },
    { date: '2025-12-17', chest: 101.9, waist: 80.6, arms: 34.2, thighs: 55.3, calves: 37.9 },
    { date: '2026-01-16', chest: 102.0, waist: 78.2, arms: 34.5, thighs: 54.9, calves: 38.1 }
  ],

  // Strength/performance metrics.  
  // Progressive overload drives strength gains even while weight decreases:contentReference[oaicite:3]{index=3}.  
  // Mile run times improve (lower is better) due to improved cardiovascular fitness.
  performance: [
    { date: '2025-07-20', benchPress: 100, squat: 140, deadlift: 180, mileRun: '8:00' },
    { date: '2025-08-19', benchPress: 104, squat: 145, deadlift: 185, mileRun: '7:45' },
    { date: '2025-09-18', benchPress: 108, squat: 150, deadlift: 190, mileRun: '7:30' },
    { date: '2025-10-18', benchPress: 112, squat: 155, deadlift: 195, mileRun: '7:15' },
    { date: '2025-11-17', benchPress: 117, squat: 160, deadlift: 200, mileRun: '7:00' },
    { date: '2025-12-17', benchPress: 121, squat: 165, deadlift: 205, mileRun: '6:45' },
    { date: '2026-01-16', benchPress: 125, squat: 170, deadlift: 210, mileRun: '6:30' }
  ],

  // Progress photos for key milestones.  
  // Use generic paths; in a real app these would map to stored images.
  gallery: [
    { id: 1, date: '2025-07-20', weight: 85, label: 'Day 1', photoUrl: '/assets/progress/user-1-day1.jpg' },
    { id: 2, date: '2025-09-20', weight: 83, label: 'Month 2', photoUrl: '/assets/progress/user-1-month2.jpg' },
    { id: 3, date: '2025-11-20', weight: 79, label: 'Month 4', photoUrl: '/assets/progress/user-1-month4.jpg' },
    { id: 4, date: '2025-12-20', weight: 78, label: 'Month 5', photoUrl: '/assets/progress/user-1-month5.jpg' },
    { id: 5, date: '2026-01-20', weight: 76, label: 'Current', photoUrl: '/assets/progress/user-1-current.jpg' }
  ],

  // Daily activity heatmap for the last 365 days.  
  // Intensity is a 0–4 scale (0 = rest, 4 = very intense).  
  // Duration (mins) reflects session length; deload weeks every 8 weeks reduce both intensity and duration.  
  // A helper function builds the 365‑day array starting 365 days before the start of the cut phase.
  activityHeatmap: (() => {
    const start = new Date('2025-01-21');
    const heatmap = [];
    for (let i = 0; i < 365; i++) {
      const d = new Date(start);
      d.setDate(d.getDate() + i);
      const iso = d.toISOString().split('T')[0];
      const dow = d.getDay(); // 0=Sun,1=Mon,...6=Sat
      let intensity, duration;
      // Training pattern: heavy compound sessions on Mon/Tue/Thu/Fri, moderate Wed, active rest Sat, rest Sun
      if (dow === 1 || dow === 2 || dow === 4) {
        intensity = Math.random() < 0.6 ? 4 : 3;
        duration = 60 + Math.floor(Math.random() * 31); // 60–90 min
      } else if (dow === 3) {
        intensity = 3;
        duration = 45 + Math.floor(Math.random() * 16); // 45–60 min
      } else if (dow === 5) {
        intensity = Math.random() < 0.4 ? 4 : 3;
        duration = 50 + Math.floor(Math.random() * 31); // 50–80 min
      } else if (dow === 6) {
        const r = Math.random();
        if (r < 0.2) intensity = 0;
        else if (r < 0.6) intensity = 1;
        else intensity = 2;
        duration = 20 + Math.floor(Math.random() * 26); // 20–45 min
      } else {
        intensity = 0;
        duration = 0;
      }
      // Deload every 8th week (weeks are indexed from 0). Reduce intensity/duration.
      const weekNum = Math.floor(i / 7);
      if (weekNum % 8 === 7 && intensity > 0) {
        intensity = Math.max(0, intensity - 1);
        duration = Math.floor(duration * 0.6);
      }
      heatmap.push({ date: iso, intensity, duration });
    }
    return heatmap;
  })()
};
