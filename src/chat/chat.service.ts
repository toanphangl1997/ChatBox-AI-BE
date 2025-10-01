import { HttpService } from '@nestjs/axios';
import { Injectable } from '@nestjs/common';
import { firstValueFrom } from 'rxjs';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class ChatService {
  constructor(
    private prisma: PrismaService,
    private httpService: HttpService,
  ) {}

  // Hàm gọi AI
  private async askAI(content: string): Promise<string> {
    const response = await firstValueFrom(
      this.httpService.post(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          model: 'llama-3.1-8b-instant',
          messages: [{ role: 'user', content }],
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.GROQ_KEY}`,
            'Content-Type': 'application/json',
          },
        },
      ),
    );

    return (
      response.data.choices?.[0]?.message?.content || 'AI không trả lời được'
    );
  }

  // User login → lưu lịch sử
  async sendMessageWithHistory(userId: number, content: string) {
    // Tìm conversation cũ (nếu có), nếu chưa có thì tạo
    let conversation = await this.prisma.conversation.findFirst({
      where: { userId },
    });

    if (!conversation) {
      conversation = await this.prisma.conversation.create({
        data: { title: 'AI Chat', userId },
      });
    }

    // Lưu message user
    const userMsg = await this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: userId,
        content,
        isAI: false,
      },
      include: {
        sender: true, // lấy info user luôn
      },
    });

    // Gọi AI
    const aiReply = await this.askAI(content);

    // Lưu message AI
    const aiMsg = await this.prisma.message.create({
      data: {
        conversationId: conversation.id,
        senderId: null, // AI thì không có user
        content: aiReply,
        isAI: true,
      },
    });

    return { conversationId: conversation.id, userMsg, aiMsg };
  }

  // Guest → chỉ trả lời, không lưu DB
  async sendMessageAsGuest(content: string) {
    const aiReply = await this.askAI(content);
    return { isAI: true, content: aiReply };
  }

  // Lấy lịch sử theo conversation
  async getMessages(conversationId: number) {
    return this.prisma.message.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      include: {
        sender: true, //  không còn null
      },
    });
  }
}
