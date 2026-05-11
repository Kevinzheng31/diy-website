type AdminProfileResult = {
  isAdmin: boolean
  profileExists: boolean
  error: any | null
  usedColumn: 'is_admin' | 'admin' | null
}

function isMissingColumnError(error: any): boolean {
  if (!error) {
    return false
  }

  const code = String(error.code || '')
  const message = String(error.message || '').toLowerCase()

  return (
    code === '42703' ||
    (message.includes('column') && message.includes('does not exist')) ||
    message.includes('has no field')
  )
}

export async function getAdminProfileFlag(
  supabaseClient: any,
  userId: string
): Promise<AdminProfileResult> {
  const tryColumns: Array<'is_admin' | 'admin'> = ['is_admin', 'admin']

  for (const column of tryColumns) {
    const { data, error } = await supabaseClient
      .from('profiles')
      .select(column)
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      if (column === 'is_admin' && isMissingColumnError(error)) {
        continue
      }
      return {
        isAdmin: false,
        profileExists: false,
        error,
        usedColumn: column,
      }
    }

    return {
      isAdmin: data?.[column] === true,
      profileExists: !!data,
      error: null,
      usedColumn: column,
    }
  }

  return {
    isAdmin: false,
    profileExists: false,
    error: null,
    usedColumn: null,
  }
}

