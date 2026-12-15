export function presentUser(user, mode = 'public') {
  if (!user) return null;
  const base = {
    id: user._id || user.id,
    name: user.name,
    college: user.college || '',
    program: user.program || '',
    year: user.year ?? null,
    bio: user.bio || '',
    avatarColor: user.avatarColor || '#1e6b57',
    canTeach: user.canTeach || [],
    wantToLearn: user.wantToLearn || [],
    availability: user.availability || [],
    badges: user.badges || [],
    ratingAvg: user.ratingAvg || 0,
    ratingCount: user.ratingCount || 0,
    taughtCount: user.taughtCount || 0,
    learnedCount: user.learnedCount || 0,
    sessionCount: user.sessionCount || 0,
    role: user.role,
  };
  if (mode === 'self' || mode === 'admin') {
    base.email = user.email;
    base.status = user.status;
    base.learnedSkills = user.learnedSkills || [];
    base.taughtSkills = user.taughtSkills || [];
  }
  if (mode === 'admin') {
    base.flaggedFake = Boolean(user.flaggedFake);
    base.createdAt = user.createdAt;
  }
  return base;
}

export function presentReview(review) {
  return {
    id: review._id,
    exchangeId: review.exchange?._id || review.exchange,
    rating: review.rating,
    comment: review.comment,
    skill: review.skill,
    createdAt: review.createdAt,
    reviewer: review.reviewer?.name
      ? {
          id: review.reviewer._id,
          name: review.reviewer.name,
          avatarColor: review.reviewer.avatarColor,
        }
      : { id: review.reviewer },
    revieweeId: review.reviewee?._id || review.reviewee,
  };
}

export function presentExchange(doc) {
  return {
    id: doc._id,
    requester: presentUser(doc.requester),
    recipient: presentUser(doc.recipient),
    offerSkill: doc.offerSkill || '',
    requestSkill: doc.requestSkill || '',
    note: doc.note || '',
    status: doc.status,
    proposedTimes: doc.proposedTimes || [],
    scheduledAt: doc.scheduledAt,
    durationMin: doc.durationMin || 60,
    meetingLink: doc.meetingLink || '',
    completedAt: doc.completedAt,
    createdAt: doc.createdAt,
  };
}

export function presentMessage(message) {
  const sender = message.sender;
  return {
    id: message._id,
    conversationId: message.conversation?._id || message.conversation,
    body: message.body,
    createdAt: message.createdAt,
    sender: sender?.name
      ? { id: sender._id, name: sender.name, avatarColor: sender.avatarColor }
      : { id: sender },
  };
}
