import { listMail } from '../server/src/services/mailService.js';
import { closeDatabase } from '../server/src/database/connection.js';

const args = process.argv.slice(2);
const emailArg = args.find((arg) => arg.startsWith('--email='));
const limitArg = args.find((arg) => arg.startsWith('--limit='));

const email = emailArg ? emailArg.split('=').slice(1).join('=') : null;
const limit = limitArg ? Number(limitArg.split('=')[1]) : 10;

const messages = listMail({ email, limit });

if (messages.length === 0) {
  console.log('No messages found.' + (email ? ` Recipient filter: ${email}` : ''));
} else {
  console.log(`CampusHub development mailbox (${messages.length} message${messages.length === 1 ? '' : 's'})`);
  console.log('='.repeat(72));
  for (const message of messages) {
    console.log(`#${message.id}  ${message.createdAt}`);
    console.log(`To: ${message.recipient}`);
    console.log(`Subject: ${message.subject}`);
    if (message.link) console.log(`Link: ${message.link}`);
    console.log('-'.repeat(72));
    console.log(message.body);
    console.log('='.repeat(72));
  }
}

closeDatabase();
