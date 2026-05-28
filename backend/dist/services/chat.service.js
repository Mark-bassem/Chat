"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateChatParticipant = exports.getSingleChatService = exports.getUserChatsService = exports.createChatService = void 0;
const socket_1 = require("../lib/socket");
const chat_model_1 = __importDefault(require("../models/chat.model"));
const message_model_1 = __importDefault(require("../models/message.model"));
const user_model_1 = __importDefault(require("../models/user.model"));
const app_error_1 = require("../utils/app-error");
const createChatService = async (userId, body) => {
    const { participantId, isGroup, participants, groupName } = body;
    let chat;
    let allParticipantIds = [];
    // Validate that either group chat or participantId is provided
    if (!isGroup && !participantId && (!participants?.length || !groupName)) {
        throw new app_error_1.BadRequestException("Invalid chat creation: Provide either participantId for 1-on-1 chat or isGroup, participants, and groupName for group chat");
    }
    if (isGroup && participants?.length && groupName) {
        // Validate group chat creation
        if (participants.includes(userId)) {
            throw new app_error_1.BadRequestException("You cannot add yourself to a group chat");
        }
        allParticipantIds = [userId, ...participants];
        chat = await chat_model_1.default.create({
            participants: allParticipantIds,
            isGroup: true,
            groupName,
            createdBy: userId,
        });
    }
    else if (participantId) {
        // Prevent self-chat
        if (participantId === userId) {
            throw new app_error_1.BadRequestException("You cannot create a chat with yourself");
        }
        const otherUser = await user_model_1.default.findById(participantId);
        if (!otherUser)
            throw new app_error_1.NotFoundException("User not found");
        allParticipantIds = [userId, participantId];
        const existingChat = await chat_model_1.default.findOne({
            participants: {
                $all: allParticipantIds,
                $size: 2,
            },
        }).populate("participants", "name avatar");
        if (existingChat)
            return existingChat;
        chat = await chat_model_1.default.create({
            participants: allParticipantIds,
            isGroup: false,
            createdBy: userId,
        });
    }
    else {
        // This handles the case where isGroup is true but participants or groupName is missing
        throw new app_error_1.BadRequestException("For group chat, please provide participants and groupName");
    }
    // Implement websocket
    const populatedChat = await chat?.populate("participants", "name avatar isAI");
    const particpantIdStrings = populatedChat?.participants?.map((p) => {
        return p._id?.toString();
    });
    (0, socket_1.emitNewChatToParticpants)(particpantIdStrings, populatedChat);
    return chat;
};
exports.createChatService = createChatService;
const getUserChatsService = async (userId) => {
    const chats = await chat_model_1.default.find({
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
exports.getUserChatsService = getUserChatsService;
const getSingleChatService = async (chatId, userId) => {
    const chat = await chat_model_1.default.findOne({
        _id: chatId,
        participants: {
            $in: [userId],
        },
    }).populate("participants", "name avatar isAI");
    if (!chat)
        throw new app_error_1.BadRequestException("Chat not found or you are not authorized to view this chat");
    const messages = await message_model_1.default.find({ chatId })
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
exports.getSingleChatService = getSingleChatService;
const validateChatParticipant = async (chatId, userId) => {
    const chat = await chat_model_1.default.findOne({
        _id: chatId,
        participants: {
            $in: [userId],
        },
    });
    if (!chat)
        throw new app_error_1.BadRequestException("User not a participant in chat");
    return chat;
};
exports.validateChatParticipant = validateChatParticipant;
