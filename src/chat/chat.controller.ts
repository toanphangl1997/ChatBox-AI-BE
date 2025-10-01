import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from 'src/auth/jwt.guard';
import { OptionalJwtAuthGuard } from 'src/auth/optional-jwt.guard';
import { ChatService } from './chat.service';

@Controller('/api/chat')
export class ChatController {
  constructor(private chatService: ChatService) {}

  // // Route có thể chạy cả guest lẫn user
  @UseGuards(OptionalJwtAuthGuard) // dùng guard optional
  @Post('message')
  async sendMessage(@Body('content') content: string, @Request() req: any) {
    if (req.user) {
      // Đăng nhập → lưu lịch sử
      return this.chatService.sendMessageWithHistory(req.user.userId, content);
    } else {
      // Guest → chỉ trả lời, không lưu DB
      return this.chatService.sendMessageAsGuest(content);
    }
  }

  // Chỉ user login mới được lấy messages của conversation
  @UseGuards(JwtAuthGuard)
  @Get('conversation/:id/messages')
  async getMessages(@Param('id', ParseIntPipe) conversationId: number) {
    return this.chatService.getMessages(conversationId);
  }
}
