const { generateText, hasGeminiKey, extractJson } = require('./geminiProvider');

async function generateBacklogSolution(studentData, prerequisites, examCalendar, eligibilityRules) {
  const target = studentData.target || 'placement';
  const backlogs = studentData.backlogs || [];

  const targetLabels = {
    placement: 'Campus Placement / Job Recruitment',
    higher_studies: 'Higher Studies (M.Tech / MS / MBA)',
    scholarship: 'Scholarship Eligibility'
  };

  const prompt = `You are an expert academic advisor AI specializing in helping students clear backlogs and achieve their career goals.

The student's target goal is: **${targetLabels[target]}**

Analyze the student's profile and return ONLY valid JSON (no markdown, no extra text) in this EXACT structure:

{
  "clearing_order": [
    {"course": "", "reason": "", "priority_rank": 1, "weeks_to_clear": 2}
  ],
  "deadline_alerts": [
    {"course": "", "deadline": "", "days_left": 0, "urgency": "high/medium/low", "action": ""}
  ],
  "eligibility_impact": [
    {"opportunity": "", "currently_eligible": false, "blocking_courses": [], "advice": "", "after_clearing": ""}
  ],
  "strategies": [
    {
      "course": "",
      "study_strategy": "",
      "daily_hours": 2,
      "key_topics": ["", ""],
      "resources": ["", ""],
      "tips": ""
    }
  ],
  "learning_plan": {
    "total_weeks": 8,
    "weekly_breakdown": [
      {"week": 1, "focus": "", "tasks": ["", ""], "milestone": ""}
    ],
    "daily_schedule": {
      "morning": "",
      "afternoon": "",
      "evening": ""
    },
    "target_specific_advice": ""
  },
  "risk_assessment": {"level": "low/medium/high", "reason": "", "consequence_if_ignored": ""},
  "summary_message": ""
}

STUDENT PROFILE:
${JSON.stringify(studentData, null, 2)}

SCHEDULING CONSTRAINTS:
- Next exam date: ${studentData.examDate || 'not provided'}.
- Available study days (0 = Monday, 6 = Sunday): ${JSON.stringify(studentData.studyDays || [])}.
- Daily study limit on those days: ${studentData.dailyStudyHours || 'not provided'} hours.
- Subject topics, difficulty, estimated effort, and per-subject exam dates (when supplied) are included in the student profile; use them to prioritize and pace the plan.
- Respect these limits. If the workload cannot reasonably fit, say so plainly and suggest practical choices.
- Do not invent form deadlines or exam dates. Use only dates from the profile or exam calendar; otherwise leave deadline alerts empty.
- Requirements vary by employer and institution. Never guarantee that clearing a backlog makes the student eligible.

PREREQUISITES MAP: ${JSON.stringify(prerequisites)}
EXAM CALENDAR: ${JSON.stringify(examCalendar)}
ELIGIBILITY RULES: ${JSON.stringify(eligibilityRules)}
Today's date: ${new Date().toISOString().split('T')[0]}

STRICT INSTRUCTIONS:
- The student's goal is ${targetLabels[target]} — tailor ALL advice specifically for this goal.
- For PLACEMENT: focus on clearing backlogs quickly, highlight aptitude/coding relevance, mention company-specific backlog rules.
- For HIGHER STUDIES: focus on CGPA recovery, entrance exam timing (GATE/GRE), mention how backlogs affect admission chances.
- For SCHOLARSHIP: focus on CGPA requirements, attendance rules, which backlogs to clear to maximize CGPA impact.
- In "strategies", give a per-course study plan with specific resources (YouTube channels, books, websites).
- In "learning_plan", give a week-by-week breakdown tailored to clear all backlogs before the next exam cycle.
- Sequence backlogs respecting prerequisites AND exam dates.
- Be highly specific, actionable, and motivating — not generic.
- Return ONLY valid JSON. No markdown, no explanations outside the JSON.`;

  // Dynamic local plan if neither server-side provider has a key.
  if (!hasGeminiKey()) {
    console.log('Using offline plan because no AI provider key is configured.');
    const today = new Date();

    const targetAdvice = {
      placement: 'Some employers set active-backlog requirements at particular hiring stages. Check the current criteria for each role and campus drive.',
      higher_studies: 'Admissions requirements vary by program and institution. Review the current eligibility criteria for each course you plan to apply to.',
      scholarship: 'Scholarship rules differ by provider and year. Check the current CGPA, backlog, and attendance requirements for each award.'
    };

    const clearing_order = backlogs.map((b, i) => ({
      course: b.course,
      reason: i === 0
        ? `Clear first — highest impact on your ${target.replace('_', ' ')} goal.`
        : `Clear after ${backlogs[i - 1].course} based on exam schedule and prerequisites.`,
      priority_rank: i + 1,
      weeks_to_clear: 3 + i
    }));

    const deadline_alerts = studentData.examDate ? backlogs.map(b => {
      const daysLeft = Math.max(0, Math.ceil((new Date(`${studentData.examDate}T00:00:00Z`) - today) / (24 * 60 * 60 * 1000)));
      return {
        course: b.course,
        deadline: studentData.examDate,
        days_left: daysLeft,
        urgency: daysLeft < 15 ? 'high' : daysLeft < 30 ? 'medium' : 'low',
        action: 'Use this date to pace revision and confirm the official exam schedule with your institution.'
      };
    }) : [];

    const strategies = backlogs.map(b => ({
      course: b.course,
      study_strategy: `Focus on previous year question papers (last 5 years) and understand the core concepts. Spend 2 hours daily with active recall.`,
      daily_hours: 2,
      key_topics: [`Core fundamentals of ${b.course}`, `Frequently asked exam questions`, `Practical applications`],
      resources: [`YouTube: Gate Smashers`, `Book: Standard textbook for ${b.course}`, `Website: GeeksforGeeks`],
      tips: `Practice past papers under timed conditions. Form a study group for accountability.`
    }));

    const weeklyBreakdown = backlogs.map((b, i) => ({
      week: i + 1,
      focus: `${b.course} — Intensive Preparation`,
      tasks: [
        `Read and summarize all key chapters of ${b.course}`,
        `Solve 50 previous year questions`,
        `Take 2 mock tests and review mistakes`
      ],
      milestone: `Complete ${b.course} preparation — ready for exam`
    }));

    return {
      clearing_order,
      deadline_alerts,
      eligibility_impact: [
        {
          opportunity: target === 'placement' ? 'Campus Placement Drive' : target === 'scholarship' ? 'Merit Scholarship' : 'M.Tech / MS Admission',
          currently_eligible: backlogs.length === 0,
          blocking_courses: backlogs.map(b => b.course),
          advice: backlogs.length > 0
            ? `These ${backlogs.length} backlog(s) may affect your options. Check current requirements for your specific ${target.replace('_', ' ')} opportunities.`
            : 'No backlogs were listed. Review the current requirements for your specific opportunities.',
          after_clearing: 'Clearing these subjects may expand your options, but eligibility depends on each institution or employer’s current criteria.'
        }
      ],
      strategies,
      learning_plan: {
        total_weeks: backlogs.length * 3 + 2,
        weekly_breakdown: weeklyBreakdown,
        daily_schedule: {
          morning: `Study one focused topic for up to ${studentData.dailyStudyHours || 2} hours on a day you are available.`,
          afternoon: 'Use a separate available day for practice questions or a past paper; take a break between sessions.',
          evening: 'On another available day, briefly review errors and recall key ideas. Keep rest days free.',
          available_days: studentData.studyDays || [0, 1, 2, 3, 4, 5],
          daily_hours: Number(studentData.dailyStudyHours) || 2,
          exam_date: studentData.examDate || null
        },
        target_specific_advice: targetAdvice[target]
      },
      risk_assessment: {
        level: backlogs.length > 2 ? 'high' : backlogs.length > 0 ? 'medium' : 'low',
        reason: backlogs.length > 0
          ? `${backlogs.length} pending backlog(s) are actively blocking your ${target.replace('_', ' ')} goal.`
          : 'No active backlogs — you are on track!',
        consequence_if_ignored: 'If you miss an exam opportunity, ask your institution when the next attempt is available and adjust your plan.'
      },
      summary_message: `You have ${backlogs.length} backlog(s): ${backlogs.map(b => b.course).join(', ')}. Follow this personalized plan to clear them and achieve your goal of ${targetLabels[target]}!`
    };
  }

  try {
    const result = await generateText(prompt, { json: true, maxTokens: 8192, validate: extractJson });
    return result.value;
  } catch (error) {
    console.warn(`Gemini Flash-Lite unavailable (${Number(error?.status || error?.statusCode) || error?.code || error?.name || 'unknown error'}); returning a clearly labeled local study plan.`);
    return createOfflinePlan(studentData, backlogs, target, targetLabels);
  }
}

function createOfflinePlan(studentData, backlogs, target, targetLabels) {
  const ordered = [...backlogs].sort((a, b) => {
    if (a.examDate && b.examDate && a.examDate !== b.examDate) return a.examDate.localeCompare(b.examDate);
    if (a.examDate) return -1;
    if (b.examDate) return 1;
    return (a.semester || 0) - (b.semester || 0);
  });
  const clearing_order = ordered.map((backlog, index) => ({
    course: backlog.course,
    reason: backlog.examDate ? `Prioritized by the exam date you entered (${backlog.examDate}).` : 'Prioritized by semester; confirm the exam timetable with your institution.',
    priority_rank: index + 1,
    weeks_to_clear: Math.max(1, Math.ceil((Number(backlog.estimatedHours) || 18) / Math.max(1, (Number(studentData.dailyStudyHours) || 2) * Math.max(1, (studentData.studyDays || []).length))))
  }));
  const strategies = ordered.map(backlog => ({
    course: backlog.course,
    study_strategy: 'Review the syllabus, practice past questions, and use active recall. Check difficult answers against your course notes or instructor guidance.',
    daily_hours: Math.min(Number(studentData.dailyStudyHours) || 2, 2),
    key_topics: backlog.topics?.length ? backlog.topics : [`Core concepts in ${backlog.course}`, 'Past exam questions'],
    resources: ['Your course notes and syllabus', 'Past papers provided by your institution'],
    tips: 'Keep an error log and revisit missed questions after a day and again after a week.'
  }));
  const weekly_breakdown = ordered.map((backlog, index) => ({
    week: index + 1,
    focus: backlog.course,
    tasks: ['Review the syllabus and identify weak topics', 'Study in short sessions on your selected study days', 'Solve and review past questions'],
    milestone: `Complete a timed practice set for ${backlog.course} and review mistakes.`
  }));
  return {
    clearing_order,
    deadline_alerts: ordered.filter(item => item.examDate).map(item => ({ course: item.course, deadline: item.examDate, days_left: Math.max(0, Math.ceil((new Date(`${item.examDate}T00:00:00Z`) - new Date()) / 86400000)), urgency: 'medium', action: 'Confirm this exam date with your institution and plan revision backwards from it.' })),
    eligibility_impact: [{ opportunity: targetLabels[target], currently_eligible: ordered.length === 0, blocking_courses: ordered.map(item => item.course), advice: 'Requirements vary by institution and employer; check the current criteria for each opportunity.', after_clearing: 'Clearing these courses may expand your options, subject to the current requirements.' }],
    strategies,
    learning_plan: {
      total_weeks: Math.max(ordered.length, 1),
      weekly_breakdown,
      daily_schedule: { morning: 'Use one selected study day for focused concept review.', afternoon: 'On another selected study day, solve practice questions.', evening: 'Review your error log briefly and keep rest days free.', available_days: studentData.studyDays || [], daily_hours: Number(studentData.dailyStudyHours) || 2, exam_date: studentData.examDate || null },
      target_specific_advice: 'This is a locally generated outline. Adjust the order against confirmed exam dates and your institution’s requirements.'
    },
    risk_assessment: { level: ordered.length > 2 ? 'high' : 'medium', reason: `${ordered.length} pending course(s) need a realistic study schedule.`, consequence_if_ignored: 'Missing an exam opportunity may delay progress; confirm the next available attempt with your institution.' },
    summary_message: `A basic offline study plan is ready for ${ordered.length} course(s). Gemini is temporarily unavailable, so review this outline against your syllabus and confirmed exam dates.`,
    generation_mode: 'offline_fallback'
  };
}

module.exports = { generateBacklogSolution };
