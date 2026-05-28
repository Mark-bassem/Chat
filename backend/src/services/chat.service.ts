import { emitNewChatToParticpants } from "../lib/socket";
import ChatModel from "../models/chat.model";
import MessageModel from "../models/message.model";
import UserModel from "../models/user.model";
import { BadRequestException, NotFoundException } from "../utils/app-error";

export const createChatService = async (
  userId: string | undefined,
  body: {
    participantId?: string;
    isGroup?: boolean;
    participants?: string[];
    groupName?: string;
  }
) => {
  if (!userId) throw new BadRequestException("Unauthorized: User ID is required");

  const { participantId, isGroup, participants, groupName } = body;

  let chat;
  let allParticipantIds: string[] = [];

  // Validate that either group chat or participantId is provided
  if (!isGroup && !participantId && (!participants?.length || !groupName)) {
    throw new BadRequestException(
      "Invalid chat creation: Provide either participantId for 1-on-1 chat or isGroup, participants, and groupName for group chat"
    );
  }

  if (isGroup && participants?.length && groupName) {
    // Validate group chat creation
    if (participants.includes(userId)) {
      throw new BadRequestException("You cannot add yourself to a group chat");
    }

    allParticipantIds = [userId, ...participants];
    chat = await ChatModel.create({
      participants: allParticipantIds,
      isGroup: true,
      groupName,
      createdBy: userId,
    });
  } else if (participantId) {
    // Prevent self-chat
    if (participantId === userId) {
      throw new BadRequestException("You cannot create a chat with yourself");
    }

    const otherUser = await UserModel.findById(participantId);
    if (!otherUser) throw new NotFoundException("User not found");

    allParticipantIds = [userId, participantId];
    const existingChat = await ChatModel.findOne({
      participants: {
        $all: allParticipantIds,
        $size: 2,
      },
    }).populate("participants", "name avatar");

    if (existingChat) return existingChat;

    chat = await ChatModel.create({
      participants: allParticipantIds,
      isGroup: false,
      createdBy: userId,
    });
  } else {
    // This handles the case where isGroup is true but participants or groupName is missing
    throw new BadRequestException(
      "For group chat, please provide participants and groupName"
    );
  }

  // Implement websocket
  const populatedChat = await chat?.populate(
    "participants",
    "name avatar isAI"
  );
  const particpantIdStrings = populatedChat?.participants?.map((p) => {
    return p._id?.toString();
  });

  emitNewChatToParticpants(particpantIdStrings, populatedChat);

  return chat;
};

export const getUserChatsService = async (userId: string | undefined) => {
  if (!userId) throw new BadRequestException("Unauthorized: User ID is required");

  const chats = await ChatModel.find({
    participants: {
      $in: [userId],
    },
  })
    .populate("participants", "name avatar isAI")
    .populate({
      path: "lastMessage",
      populate: {
        path: "sender",
        select: "name avatar",
      },
    })
    .sort({ updatedAt: -1 });
  return chats;
};

export const getSingleChatService = async (chatId: string, userId: string | undefined) => {
  if (!userId) throw new BadRequestException("Unauthorized: User ID is required");

  const chat = await ChatModel.findOne({
    _id: chatId,
    participants: {
      $in: [userId],
    },
  }).populate("participants", "name avatar isAI");

  if (!chat)
    throw new BadRequestException(
      "Chat not found or you are not authorized to view this chat"
    );

  const messages = await MessageModel.find({ chatId })
    .populate("sender", "name avatar")
    .populate({
      path: "replyTo",
      select: "content image sender",
      populate: {
        path: "sender",
        select: "name avatar",
      },
    })
    .sort({ createdAt: 1 });

  return {
    chat,
    messages,
  };
};

export const validateChatParticipant = async (
  chatId: string,
  userId: string
) => {
  const chat = await ChatModel.findOne({
    _id: chatId,
    participants: {
      $in: [userId],
    },
  });
  if (!chat) throw new BadRequestException("User not a participant in chat");
  return chat;
};