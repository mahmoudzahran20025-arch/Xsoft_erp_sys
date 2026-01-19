import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="mb-4 flex justify-center">
          <ShieldAlert className="h-16 w-16 text-red-500" />
        </div>
        <h1 className="mb-2 text-3xl font-bold">غير مصرح</h1>
        <p className="mb-2 text-xl text-muted-foreground">Unauthorized</p>
        <p className="mb-6 text-gray-600">
          ليس لديك صلاحية للوصول إلى هذه الصفحة
        </p>
        <p className="mb-8 text-gray-600">
          You don&apos;t have permission to access this page
        </p>
        <Link
          href="/dashboard"
          className="rounded-md bg-blue-600 px-6 py-3 text-white hover:bg-blue-700"
        >
          العودة إلى لوحة التحكم / Back to Dashboard
        </Link>
      </div>
    </div>
  )
}
