import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { generateText } from 'ai';
import { openai } from '@ai-sdk/openai';
import { register as registerOTelFI } from './instrumentation';

// Initialize instrumentation once per runtime instance
registerOTelFI();

interface RequestBody {
  message: string;
  name?: string;
}

const model = openai('gpt-4o-mini');

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  try {
    if (!event.body) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
        },
        body: JSON.stringify({
          error: 'Request body is required'
        }),
      };
    }

    const body: RequestBody = JSON.parse(event.body);
    
    if (!body.message) {
      return {
        statusCode: 400,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
        },
        body: JSON.stringify({
          error: 'Message is required'
        }),
      };
    }

    console.log(`Processing message from ${body.name || 'anonymous'}: ${body.message}`);

    const response = await generateText({
      model,
      system: `You are a friendly AI assistant. Reply to the user's message with a warm greeting and include an inspiring thought for the day. Keep your response conversational and uplifting.`,
      prompt: `User message: "${body.message}"${body.name ? ` (from ${body.name})` : ''}

Please respond with:
1. A warm greeting acknowledging their message
2. A thoughtful, inspiring quote or wisdom for the day
3. Keep it friendly and encouraging`,
      experimental_telemetry: { isEnabled: true },
    });

    const result = {
      reply: response.text,
      originalMessage: body.message,
      name: body.name || null,
      timestamp: new Date().toISOString(),
    };

    console.log(`Reply generated for ${body.name || 'anonymous'}`);

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
      body: JSON.stringify(result),
    };

  } catch (error) {
    console.error('Error processing request:', error);
    
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
      body: JSON.stringify({
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      }),
    };
  }
};