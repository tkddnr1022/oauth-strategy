import Loki from 'lokijs';

export interface User {
  id: string;
  email: string;
  name: string;
  picture?: string;
  provider: string;
  providerId: string;
  createdAt: Date;
}

const db = new Loki('oauth-demo.db');

const users = db.addCollection<User>('users', {
  indices: ['email', 'providerId'],
});

export function findOrCreateUser(userData: {
  email: string;
  name: string;
  picture?: string;
  provider: string;
  providerId: string;
}): User {
  let user = users.findOne({ providerId: userData.providerId });

  if (!user) {
    user = users.insert({
      id: crypto.randomUUID(),
      ...userData,
      createdAt: new Date(),
    });
  }

  return user!;
}

export function findUserById(id: string): User | null {
  return users.findOne({ id });
}
