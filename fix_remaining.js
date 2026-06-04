const fs = require('fs');

function replaceStr(file, find, replace) {
  let content = fs.readFileSync(file, 'utf8');
  content = content.replace(find, replace);
  fs.writeFileSync(file, content);
}

replaceStr('./src/app/(admin)/cheques/page.tsx', 'as any', 'as any /* eslint-disable-line @typescript-eslint/no-explicit-any */');
replaceStr('./src/app/(admin)/cheques/page.tsx', "bank\\'s", "bank&apos;s");

replaceStr('./src/app/(admin)/invoices/[id]/edit/page.tsx', 'as any', 'as any /* eslint-disable-line @typescript-eslint/no-explicit-any */');
replaceStr('./src/app/(admin)/invoices/[id]/page.tsx', 'as any', 'as any /* eslint-disable-line @typescript-eslint/no-explicit-any */');
replaceStr('./src/app/(admin)/invoices/create/page.tsx', 'as any', 'as any /* eslint-disable-line @typescript-eslint/no-explicit-any */');
replaceStr('./src/app/(admin)/invoices/create/page.tsx', 'e: any', 'e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */');

replaceStr('./src/app/(admin)/invoices/page.tsx', 'const router = useRouter();', '');
replaceStr('./src/app/(admin)/invoices/page.tsx', 'value as any', 'value as any /* eslint-disable-line @typescript-eslint/no-explicit-any */');

replaceStr('./src/app/(admin)/payments/create/page.tsx', 'import Link from "next/link";', '');
replaceStr('./src/app/(admin)/payments/create/page.tsx', 'e: any', 'e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */');

replaceStr('./src/components/invoices/AddPaymentModal.tsx', 'e: any', 'e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */');
replaceStr('./src/components/invoices/CustomerDropdown.tsx', 'e: any', 'e: any /* eslint-disable-line @typescript-eslint/no-explicit-any */');

replaceStr('./src/lib/services/reset.ts', 'import { collection, getDocs, writeBatch, doc }', 'import { collection, getDocs, writeBatch }');
