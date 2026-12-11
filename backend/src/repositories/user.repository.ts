import prisma from "../lib/prisma";

type CreateUserInput = {
  email: string;
  passwordHash: string;
};

export async function createUser(userData: CreateUserInput) {
  return prisma.user.create({
    data: userData,
  });
}

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email },
  });
}
