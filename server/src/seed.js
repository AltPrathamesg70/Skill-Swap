import { pathToFileURL } from 'url';
import bcrypt from 'bcryptjs';
import './config.js';
import { connectDb } from './db.js';
import { User } from './models/User.js';
import { Exchange } from './models/Exchange.js';
import { Conversation } from './models/Conversation.js';
import { Message } from './models/Message.js';
import { Review } from './models/Review.js';
import { Report } from './models/Report.js';
import { openConversation, postMessage } from './services/chat.js';
import { completeExchange, createReview } from './services/exchangeFlow.js';
import { meetingLinkFor } from './utils/skills.js';
import mongoose from 'mongoose';

const COLLEGE = 'Northwind College';

function atHour(daysAhead, hour) {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(hour, 0, 0, 0);
  return date;
}

export async function seed() {
  await Promise.all([
    User.deleteMany({}),
    Exchange.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
    Review.deleteMany({}),
    Report.deleteMany({}),
  ]);

  const studentPassword = await bcrypt.hash('Student@123', 10);
  const adminPassword = await bcrypt.hash('Admin@123', 10);

  const [admin, ananya, rohan, meera, arjun, priya, kabir, sara, dev] = await User.create([
    {
      name: 'Campus Admin',
      email: 'admin@skillswap.campus',
      password: adminPassword,
      role: 'admin',
      college: COLLEGE,
      program: 'Student Affairs',
      bio: 'Reviews reports, suspends fake accounts, and keeps exchanges safe.',
      avatarColor: '#241c16',
    },
    {
      name: 'Ananya Shah',
      email: 'ananya@skillswap.campus',
      password: studentPassword,
      college: COLLEGE,
      program: 'Computer Science',
      year: 3,
      bio: 'I build React interfaces for campus clubs and want a portfolio that looks designed on purpose.',
      avatarColor: '#c4492c',
      canTeach: [{ name: 'React', level: 'advanced', blurb: 'Components, hooks, and small app structure.' }],
      wantToLearn: [{ name: 'Graphic Design', level: 'beginner' }, { name: 'Video Editing', level: 'beginner' }],
      availability: [
        { weekday: 1, start: '16:00', end: '19:00' },
        { weekday: 3, start: '16:00', end: '18:00' },
        { weekday: 6, start: '10:00', end: '12:00' },
      ],
    },
    {
      name: 'Rohan Iyer',
      email: 'rohan@skillswap.campus',
      password: studentPassword,
      college: COLLEGE,
      program: 'Communication Design',
      year: 2,
      bio: 'I can rebuild a layout in an evening. I need someone patient to sit with me on components and hooks.',
      avatarColor: '#1d4e89',
      canTeach: [
        { name: 'Graphic Design', level: 'advanced', blurb: 'Posters, type, and layout critique.' },
        { name: 'Figma', level: 'advanced', blurb: 'Auto layout and simple design systems.' },
      ],
      wantToLearn: [{ name: 'React', level: 'beginner' }, { name: 'Git', level: 'beginner' }],
      availability: [
        { weekday: 1, start: '15:00', end: '19:00' },
        { weekday: 3, start: '17:00', end: '20:00' },
        { weekday: 5, start: '16:00', end: '18:00' },
      ],
    },
    {
      name: 'Meera Krishnan',
      email: 'meera@skillswap.campus',
      password: studentPassword,
      college: COLLEGE,
      program: 'English',
      year: 2,
      bio: 'I coach spoken English for presentations and vivas, and I am trying not to fear calculus.',
      avatarColor: '#1e6b57',
      canTeach: [
        { name: 'Spoken English', level: 'advanced', blurb: 'Pronunciation, interviews, and seminar delivery.' },
        { name: 'Public Speaking', level: 'advanced', blurb: 'Structure a 5-minute talk and survive the questions.' },
      ],
      wantToLearn: [{ name: 'Mathematics', level: 'intermediate' }, { name: 'Data Structures', level: 'beginner' }],
      availability: [
        { weekday: 2, start: '17:00', end: '19:00' },
        { weekday: 4, start: '17:00', end: '19:00' },
        { weekday: 6, start: '11:00', end: '13:00' },
      ],
    },
    {
      name: 'Arjun Patel',
      email: 'arjun@skillswap.campus',
      password: studentPassword,
      college: COLLEGE,
      program: 'Mathematics',
      year: 3,
      bio: 'Tutor for calculus and discrete math. I would like to sound clearer in project demos.',
      avatarColor: '#8d5a12',
      canTeach: [
        { name: 'Mathematics', level: 'advanced', blurb: 'Calculus, linear algebra, and problem sets.' },
        { name: 'Data Structures', level: 'advanced', blurb: 'Trees, graphs, and how to talk through them.' },
      ],
      wantToLearn: [{ name: 'Spoken English', level: 'beginner' }, { name: 'Video Editing', level: 'beginner' }],
      availability: [
        { weekday: 2, start: '16:00', end: '19:00' },
        { weekday: 4, start: '16:00', end: '20:00' },
      ],
    },
    {
      name: 'Priya Nair',
      email: 'priya@skillswap.campus',
      password: studentPassword,
      college: COLLEGE,
      program: 'Media Studies',
      year: 1,
      bio: 'I edit club recap videos and want to put a real interface behind the film society site.',
      avatarColor: '#7a3e6d',
      canTeach: [
        { name: 'Video Editing', level: 'advanced', blurb: 'Cuts, captions, and a clean 60-second recap.' },
        { name: 'Photography', level: 'intermediate', blurb: 'Campus event photos with available light.' },
      ],
      wantToLearn: [{ name: 'React', level: 'beginner' }, { name: 'Graphic Design', level: 'beginner' }],
      availability: [
        { weekday: 1, start: '18:00', end: '20:00' },
        { weekday: 3, start: '16:00', end: '18:00' },
        { weekday: 5, start: '15:00', end: '17:00' },
      ],
    },
    {
      name: 'Kabir Singh',
      email: 'kabir@skillswap.campus',
      password: studentPassword,
      college: COLLEGE,
      program: 'Computer Science',
      year: 2,
      bio: 'Happy to walk through data structures. Interviews in English are still the hard part.',
      avatarColor: '#0e6e78',
      canTeach: [
        { name: 'Data Structures', level: 'advanced', blurb: 'Arrays through graphs, with practice problems.' },
        { name: 'Python', level: 'advanced', blurb: 'Scripts, notebooks, and readable functions.' },
        { name: 'SQL', level: 'intermediate', blurb: 'Joins and the queries you actually write.' },
      ],
      wantToLearn: [{ name: 'Spoken English', level: 'intermediate' }, { name: 'Public Speaking', level: 'beginner' }],
      availability: [
        { weekday: 2, start: '18:00', end: '20:00' },
        { weekday: 6, start: '09:00', end: '12:00' },
      ],
    },
    {
      name: 'Sara Dsouza',
      email: 'sara@skillswap.campus',
      password: studentPassword,
      college: COLLEGE,
      program: 'Communication Design',
      year: 3,
      bio: 'UI designer who wants to implement her own screens instead of handing them off.',
      avatarColor: '#a33b4a',
      canTeach: [
        { name: 'Graphic Design', level: 'advanced', blurb: 'Campaign visuals and critique.' },
        { name: 'UI Design', level: 'advanced', blurb: 'Flows, spacing, and interface hierarchy.' },
        { name: 'Figma', level: 'advanced', blurb: 'Components, variants, and dev handoff.' },
      ],
      wantToLearn: [{ name: 'React', level: 'intermediate' }, { name: 'Technical Writing', level: 'beginner' }],
      availability: [
        { weekday: 3, start: '15:00', end: '18:00' },
        { weekday: 5, start: '16:00', end: '19:00' },
      ],
    },
    {
      name: 'Dev Kapoor',
      email: 'dev@skillswap.campus',
      password: studentPassword,
      college: 'Harbor Institute',
      program: 'Computer Science',
      year: 4,
      bio: 'Visiting for a joint hackathon. I train small ML models and need a poster that does not look like a screenshot.',
      avatarColor: '#3d6b32',
      canTeach: [
        { name: 'Python', level: 'advanced', blurb: 'Data cleaning and small automation.' },
        { name: 'Machine Learning', level: 'intermediate', blurb: 'A first classifier, explained slowly.' },
      ],
      wantToLearn: [{ name: 'Graphic Design', level: 'beginner' }, { name: 'UI Design', level: 'beginner' }],
      availability: [
        { weekday: 6, start: '10:00', end: '13:00' },
        { weekday: 0, start: '10:00', end: '13:00' },
      ],
    },
  ]);

  const reactSwap = await Exchange.create({
    requester: ananya._id,
    recipient: rohan._id,
    offerSkill: 'React',
    requestSkill: 'Graphic Design',
    note: 'I can do a hooks walkthrough if you can critique my club website.',
    status: 'scheduled',
    scheduledAt: atHour(-12, 17),
    durationMin: 60,
    proposedTimes: [atHour(-12, 17)],
  });
  reactSwap.meetingLink = meetingLinkFor(reactSwap._id);
  await reactSwap.save();
  await completeExchange(reactSwap);
  await createReview({
    exchange: reactSwap,
    reviewerId: ananya._id,
    rating: 5,
    comment: 'Rohan rebuilt the hierarchy of my landing page and I finally understand spacing.',
  });
  await createReview({
    exchange: reactSwap,
    reviewerId: rohan._id,
    rating: 5,
    comment: 'Ananya made hooks feel ordinary. I left with a working component.',
  });

  const mathSwap = await Exchange.create({
    requester: meera._id,
    recipient: arjun._id,
    offerSkill: 'Spoken English',
    requestSkill: 'Mathematics',
    note: 'Trade a viva rehearsal for help with this week’s calculus set.',
    status: 'scheduled',
    scheduledAt: atHour(-6, 17),
    durationMin: 90,
  });
  mathSwap.meetingLink = meetingLinkFor(mathSwap._id);
  await mathSwap.save();
  await completeExchange(mathSwap);
  await createReview({
    exchange: mathSwap,
    reviewerId: meera._id,
    rating: 5,
    comment: 'Arjun slowed the derivatives down until the steps stayed in my head.',
  });
  await createReview({
    exchange: mathSwap,
    reviewerId: arjun._id,
    rating: 4,
    comment: 'Clear feedback on pace and filler words. I would book Meera before the next demo.',
  });

  const videoSwap = await Exchange.create({
    requester: ananya._id,
    recipient: priya._id,
    offerSkill: 'React',
    requestSkill: 'Video Editing',
    note: 'Want a first pass at cutting the club recap. I can help with the society website after.',
    status: 'scheduled',
    scheduledAt: atHour(2, 17),
    durationMin: 60,
    proposedTimes: [atHour(2, 17)],
  });
  videoSwap.meetingLink = meetingLinkFor(videoSwap._id);
  await videoSwap.save();

  await Exchange.create({
    requester: kabir._id,
    recipient: meera._id,
    offerSkill: 'Data Structures',
    requestSkill: 'Spoken English',
    note: 'I can do graph problems this Thursday if you have time for a mock interview.',
    proposedTimes: [atHour(3, 18)],
  });

  await Exchange.create({
    requester: dev._id,
    recipient: sara._id,
    offerSkill: '',
    requestSkill: 'Graphic Design',
    note: 'I need a poster for an ML club demo. Happy to meet on campus Saturday.',
    proposedTimes: [atHour(4, 11)],
  });

  const pair = await openConversation(ananya._id, rohan._id, reactSwap._id);
  await postMessage({
    conversationId: pair._id,
    senderId: rohan._id,
    body: 'Your homepage is doing too much at once. Bring the Figma file and we can cut it to three sections.',
  });
  await postMessage({
    conversationId: pair._id,
    senderId: ananya._id,
    body: 'Deal. Next time I will bring the React version so you can see where the layout broke.',
  });
  await postMessage({
    conversationId: pair._id,
    senderId: rohan._id,
    body: 'Perfect. I saved a few type and spacing references too. Your navigation is already much clearer.',
  });

  const upcomingChat = await openConversation(ananya._id, priya._id, videoSwap._id);
  await postMessage({
    conversationId: upcomingChat._id,
    senderId: priya._id,
    body: 'Wednesday works. Export the recap clips before we meet and I will show you a rough cut.',
  });
  await postMessage({
    conversationId: upcomingChat._id,
    senderId: ananya._id,
    body: 'Done. I have the interview, stage, and crowd clips in one folder. See you at 5.',
  });
  await postMessage({
    conversationId: upcomingChat._id,
    senderId: priya._id,
    body: 'Nice. We can make the first 10 seconds stronger with a quick caption sequence.',
  });

  // Extra seeded threads make the Campus chat screen presentation-ready for Ananya's demo account.
  const saraChat = await openConversation(ananya._id, sara._id);
  await postMessage({
    conversationId: saraChat._id,
    senderId: sara._id,
    body: 'Your profile already has a good story. Want a quick UI review before you build the next screen?',
  });
  await postMessage({
    conversationId: saraChat._id,
    senderId: ananya._id,
    body: 'Yes please. I am starting the discover page and I keep adding too many controls.',
  });
  await postMessage({
    conversationId: saraChat._id,
    senderId: sara._id,
    body: 'Bring the wireframe. We can simplify the hierarchy and keep the filters easy to scan.',
  });

  const kabirChat = await openConversation(ananya._id, kabir._id);
  await postMessage({
    conversationId: kabirChat._id,
    senderId: ananya._id,
    body: 'Hi Kabir, I saw that you teach data structures. Are you free for a graph practice session this week?',
  });
  await postMessage({
    conversationId: kabirChat._id,
    senderId: kabir._id,
    body: 'Friday after 4 works for me. Send one problem you want to solve and we can work through it together.',
  });

  const meeraChat = await openConversation(ananya._id, meera._id);
  await postMessage({
    conversationId: meeraChat._id,
    senderId: meera._id,
    body: 'Your project pitch has a clear structure. I can help you make the opening sound more confident.',
  });
  await postMessage({
    conversationId: meeraChat._id,
    senderId: ananya._id,
    body: 'That would help a lot. I have a demo next month and I tend to rush the first minute.',
  });
  await postMessage({
    conversationId: meeraChat._id,
    senderId: meera._id,
    body: 'Let us do a short rehearsal first. We can record the opening and check the pace together.',
  });

  await Report.create({
    reporter: priya._id,
    targetUser: dev._id,
    reason: 'spam',
    details: 'The profile popped up the day of the hackathon and the bio reads like a template. Worth a look.',
    status: 'open',
  });

  console.log('Seeded SkillSwap demo campus');
  console.log('Students: any *@skillswap.campus student / Student@123');
  console.log('Admin: admin@skillswap.campus / Admin@123');
  console.log('Try Ananya Shah first — she already has history, a scheduled session, and matches.');
  return { admin, ananya, rohan, meera, arjun, priya, kabir, sara, dev };
}

const isDirect = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirect) {
  await connectDb();
  await seed();
  await mongoose.disconnect();
}
