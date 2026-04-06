export class TelegramApi {
  private readonly baseUrl: string;

  constructor(token: string) {
    this.baseUrl = `https://api.telegram.org/bot${token}`;
  }

  async call<T>(method: string, payload: unknown): Promise<T> {
    const response = await fetch(`${this.baseUrl}/${method}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as { ok: boolean; result?: T; description?: string };

    if (!response.ok || !data.ok || data.result === undefined) {
      throw new Error(`Telegram API ${method} failed: ${JSON.stringify(data)}`);
    }

    return data.result;
  }

  sendMessage(payload: {
    chat_id: number;
    text: string;
    parse_mode?: 'HTML';
    reply_markup?: unknown;
  }) {
    return this.call('sendMessage', payload);
  }
}
