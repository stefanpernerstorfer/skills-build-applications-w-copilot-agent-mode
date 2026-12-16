import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = input as Record<string, unknown>;
  
  if (!body.userId || !body.teamId || !body.type || typeof body.minutes !== 'number') {
    const error = new Error('Missing required fields: userId, teamId, type, minutes');
    throw Object.assign(error, { status: 400 });
  }

  if (!mongoose.Types.ObjectId.isValid(body.userId as string)) {
    const error = new Error('Invalid userId format');
    throw Object.assign(error, { status: 400 });
  }

  if (!mongoose.Types.ObjectId.isValid(body.teamId as string)) {
    const error = new Error('Invalid teamId format');
    throw Object.assign(error, { status: 400 });
  }

  const user = await User.findById(body.userId);
  if (!user) {
    const error = new Error('User not found');
    throw Object.assign(error, { status: 400 });
  }

  const team = await Team.findById(body.teamId);
  if (!team) {
    const error = new Error('Team not found');
    throw Object.assign(error, { status: 400 });
  }

  const points = Math.round((body.minutes as number) * 1);
  const activity = await Activity.create({
    user: body.userId,
    team: body.teamId,
    type: body.type,
    minutes: body.minutes,
    points,
    occurredAt: new Date(),
  });

  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = input as Record<string, unknown>;

  if (!body.name) {
    const error = new Error('Missing required field: name');
    throw Object.assign(error, { status: 400 });
  }

  const members = (body.members as string[] | undefined) ?? [];
  const team = await Team.create({
    name: body.name,
    mascot: body.mascot,
    members,
  });

  return team.toObject();
}

export async function getLeaderboard() {
  const pipeline = [
    {
      $group: {
        _id: '$team',
        totalPoints: { $sum: '$points' },
      },
    },
    {
      $lookup: {
        from: 'teams',
        localField: '_id',
        foreignField: '_id',
        as: 'teamData',
      },
    },
    {
      $unwind: '$teamData',
    },
    {
      $sort: { totalPoints: -1 },
    },
    {
      $project: {
        _id: 0,
        teamName: '$teamData.name',
        totalPoints: 1,
      },
    },
  ] as any[];

  const results = await Activity.aggregate(pipeline);
  return results.map((item, index) => ({
    ...item,
    rank: index + 1,
  }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail });
  if (!user) {
    const error = new Error('User not found');
    throw Object.assign(error, { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(5);

  let focus = user.fitnessGoal ?? 'strength';
  let reason = `Based on your fitness goal: ${user.fitnessGoal}`;

  if (recentActivities.length > 0) {
    const activityType = recentActivities[0].type;
    if (activityType === 'run') {
      focus = 'endurance';
      reason = `You recently completed run activity`;
    } else if (activityType === 'strength') {
      focus = 'strength';
      reason = `You recently completed strength activity`;
    } else {
      reason = `Based on your recent activity`;
    }
  }

  const workouts = await Workout.find({ focus }).lean();
  const suggestions = workouts.length > 0 ? workouts : await Workout.find().lean();
  
  return suggestions.map((w) => ({
    ...w,
    _id: w._id?.toString(),
    reason,
  }));
}

export { User };
