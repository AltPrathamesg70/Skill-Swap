import assert from 'node:assert/strict';
import { availabilityOverlapMinutes, scorePair } from './match.js';

const ananya = {
  id: 'a',
  role: 'student',
  status: 'active',
  college: 'Northwind College',
  canTeach: [{ name: 'React', level: 'advanced' }],
  wantToLearn: [{ name: 'Graphic Design', level: 'beginner' }, { name: 'Spoken English', level: 'intermediate' }],
  availability: [{ weekday: 1, start: '16:00', end: '19:00' }],
  ratingAvg: 5,
  ratingCount: 2,
  taughtCount: 1,
};

const rohan = {
  id: 'r',
  role: 'student',
  status: 'active',
  college: 'Northwind College',
  canTeach: [{ name: 'Graphic Design', level: 'advanced' }],
  wantToLearn: [{ name: 'React', level: 'beginner' }],
  availability: [{ weekday: 1, start: '15:00', end: '18:00' }],
  ratingAvg: 5,
  ratingCount: 1,
  taughtCount: 1,
};

const meera = {
  id: 'm',
  role: 'student',
  status: 'active',
  college: 'Northwind College',
  canTeach: [{ name: 'Spoken English', level: 'advanced' }],
  wantToLearn: [{ name: 'Mathematics', level: 'intermediate' }],
  availability: [{ weekday: 2, start: '17:00', end: '19:00' }],
  ratingAvg: 0,
  ratingCount: 0,
  taughtCount: 0,
};

const stranger = {
  id: 's',
  role: 'student',
  status: 'active',
  college: 'Harbor Institute',
  canTeach: [{ name: 'Photography', level: 'advanced' }],
  wantToLearn: [{ name: 'SQL', level: 'beginner' }],
  availability: [],
};

const mutual = scorePair(ananya, rohan);
const oneWay = scorePair(ananya, meera);
assert.ok(mutual, 'mutual pair should match');
assert.equal(mutual.mutual, true);
assert.ok(oneWay && oneWay.mutual === false);
assert.ok(mutual.score > oneWay.score, 'a two-way swap should outrank a one-way skill fit');
assert.equal(scorePair(ananya, stranger), null);
assert.equal(scorePair(ananya, { ...rohan, status: 'suspended' }), null);
assert.equal(scorePair(ananya, { ...ananya, id: 'a' }), null);

const withTime = scorePair(ananya, rohan);
const noTime = scorePair(ananya, { ...rohan, availability: [] });
assert.ok(withTime.score > noTime.score, 'shared free time should raise the score');

const sameCollege = scorePair(ananya, rohan);
const otherCollege = scorePair(ananya, { ...rohan, college: 'Harbor Institute' });
assert.ok(sameCollege.score > otherCollege.score);

assert.equal(
  availabilityOverlapMinutes(
    [{ weekday: 1, start: '16:00', end: '19:00' }],
    [{ weekday: 1, start: '15:00', end: '17:00' }],
  ),
  60,
);
assert.equal(
  availabilityOverlapMinutes(
    [{ weekday: 1, start: '16:00', end: '17:00' }],
    [{ weekday: 2, start: '16:00', end: '17:00' }],
  ),
  0,
);

const reactAlias = scorePair(
  { ...ananya, canTeach: [{ name: 'React.js', level: 'advanced' }] },
  rohan,
);
assert.ok(reactAlias?.teachThem.some((skill) => skill.name === 'React.js'));

console.log('match tests passed');
