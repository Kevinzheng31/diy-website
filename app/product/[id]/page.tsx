import { redirect } from 'next/navigation'

export default function LegacyProductDetailRedirect({
  params,
}: {
  params: { id: string }
}) {
  redirect(`/products/${params.id}`)
}

