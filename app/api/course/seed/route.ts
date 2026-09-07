import { NextResponse } from 'next/server';
import { getAdminDb } from '@/lib/firebase/admin';

const COURSE_TEMPLATES = [
  {
    id: 'day-1',
    day: 1,
    subject: "Day 1/5: Your first breath of fresh air 🌿",
    htmlContent: `
      <div style="font-family: 'Georgia', serif; color: #333; line-height: 1.8;">
        <h2 style="color: #66371B;">Welcome to Your 5-Day Wellness Journey 🌿</h2>
        <p>Congratulations on taking the first step! Today we begin with <strong>conscious breathing</strong> — the foundation of every yoga practice.</p>
        <h3 style="color: #66371B;">Today's Practice: 4-7-8 Breathing</h3>
        <ol>
          <li>Find a comfortable seated position outdoors if possible.</li>
          <li>Inhale through your nose for <strong>4 counts</strong>.</li>
          <li>Hold your breath for <strong>7 counts</strong>.</li>
          <li>Exhale slowly through your mouth for <strong>8 counts</strong>.</li>
          <li>Repeat 4 times.</li>
        </ol>
        <p>This simple technique activates your parasympathetic nervous system and reduces stress.</p>
        <p style="margin-top: 24px; color: #888; font-size: 14px;">Tomorrow: we'll explore gentle morning stretches. See you then! 🧘‍♀️</p>
      </div>
    `,
    links: [],
  },
  {
    id: 'day-2',
    day: 2,
    subject: "Day 2/5: Wake up with gentle stretches 🌅",
    htmlContent: `
      <div style="font-family: 'Georgia', serif; color: #333; line-height: 1.8;">
        <h2 style="color: #66371B;">Day 2: Morning Stretch Routine 🌅</h2>
        <p>Good morning! Today we'll ease into movement with 5 gentle stretches you can do before even leaving your bed.</p>
        <h3 style="color: #66371B;">Your 5-Minute Morning Flow</h3>
        <ol>
          <li><strong>Supine Twist</strong> — Lie on your back, bring one knee across your body. Hold 30 seconds each side.</li>
          <li><strong>Cat-Cow</strong> — On all fours, alternate between arching and rounding your spine. 8 breaths.</li>
          <li><strong>Child's Pose</strong> — Sink your hips back, arms extended. Rest for 5 breaths.</li>
          <li><strong>Standing Forward Fold</strong> — Let gravity decompress your spine. 30 seconds.</li>
          <li><strong>Mountain Pose</strong> — Stand tall, root through your feet, breathe deeply for 5 breaths.</li>
        </ol>
        <p style="margin-top: 24px; color: #888; font-size: 14px;">Tomorrow: we explore mindful walking meditation. 🚶‍♀️</p>
      </div>
    `,
    links: [],
  },
  {
    id: 'day-3',
    day: 3,
    subject: "Day 3/5: Mindful walking in nature 🌳",
    htmlContent: `
      <div style="font-family: 'Georgia', serif; color: #333; line-height: 1.8;">
        <h2 style="color: #66371B;">Day 3: Walking Meditation 🌳</h2>
        <p>Today, take your practice outdoors. Walking meditation connects movement with awareness.</p>
        <h3 style="color: #66371B;">How to Practice</h3>
        <ol>
          <li>Find a quiet path — a park, garden, or even a hallway.</li>
          <li>Walk slowly, feeling each foot lift, move, and place.</li>
          <li>Synchronize your breath: inhale for 3 steps, exhale for 3 steps.</li>
          <li>Notice the sensations — the air on your skin, sounds around you, the ground beneath you.</li>
          <li>Practice for 10–15 minutes.</li>
        </ol>
        <p style="margin-top: 24px; color: #888; font-size: 14px;">Tomorrow: we discover the power of gratitude journaling. 📝</p>
      </div>
    `,
    links: [],
  },
  {
    id: 'day-4',
    day: 4,
    subject: "Day 4/5: Gratitude & journaling ✨",
    htmlContent: `
      <div style="font-family: 'Georgia', serif; color: #333; line-height: 1.8;">
        <h2 style="color: #66371B;">Day 4: Gratitude Practice ✨</h2>
        <p>Gratitude rewires your brain for positivity. Today, we combine breath with reflection.</p>
        <h3 style="color: #66371B;">Your Evening Ritual</h3>
        <ol>
          <li>Find a quiet spot and close your eyes for 2 minutes of deep breathing.</li>
          <li>Write down <strong>3 things</strong> you're grateful for today.</li>
          <li>For each one, close your eyes and <em>feel</em> the gratitude in your body.</li>
          <li>Write one intention for tomorrow.</li>
        </ol>
        <p>Research shows that consistent gratitude practice improves sleep, reduces stress, and strengthens relationships.</p>
        <p style="margin-top: 24px; color: #888; font-size: 14px;">Tomorrow: your final day — a complete mini practice to carry forward! 🎉</p>
      </div>
    `,
    links: [],
  },
  {
    id: 'day-5',
    day: 5,
    subject: "Day 5/5: Your complete practice 🎉",
    htmlContent: `
      <div style="font-family: 'Georgia', serif; color: #333; line-height: 1.8;">
        <h2 style="color: #66371B;">Day 5: Bringing It All Together 🎉</h2>
        <p>Congratulations — you've completed your 5-day wellness journey! Today we combine everything into a 15-minute daily practice.</p>
        <h3 style="color: #66371B;">Your 15-Minute Daily Wellness Routine</h3>
        <ol>
          <li><strong>Breathing (3 min)</strong> — 4-7-8 technique from Day 1.</li>
          <li><strong>Movement (5 min)</strong> — Your morning stretch flow from Day 2.</li>
          <li><strong>Mindfulness (5 min)</strong> — Walking meditation or seated awareness from Day 3.</li>
          <li><strong>Gratitude (2 min)</strong> — Quick mental gratitude check-in from Day 4.</li>
        </ol>
        <p>This is yours to keep. Practice daily, and join us at <strong>Yoga in the Park Nairobi</strong> to deepen your journey with our community.</p>
        <p style="margin-top: 24px; color: #888; font-size: 14px;">Thank you for being on this journey. Namaste 🙏</p>
      </div>
    `,
    links: [],
  },
];

export async function GET() {
  try {
    const db = getAdminDb();
    const batch = db.batch();

    for (const template of COURSE_TEMPLATES) {
      const { id, ...data } = template;
      batch.set(db.collection('course_templates').doc(id), data, { merge: true });
    }

    await batch.commit();

    return NextResponse.json({
      success: true,
      message: `Seeded ${COURSE_TEMPLATES.length} course templates.`,
      templates: COURSE_TEMPLATES.map(t => t.id),
    });
  } catch (error: any) {
    console.error('Course seed error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
