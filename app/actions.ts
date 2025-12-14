'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'

export async function login(formData: FormData) {
  const supabase = await createClient()
  // Server side supabase client , please stop calling it just Server
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  redirect('/')
}

export async function signup(formData: FormData) {
  const supabase = await createClient()

  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const username = formData.get('username') as string
  const fullName = formData.get('fullName') as string

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
        full_name: fullName,
      },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/auth/callback`,
    },
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/', 'layout')
  return { success: true, message: 'Check your email to continue sign in process' }
}

export async function logout() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  revalidatePath('/', 'layout')
  redirect('/login')
}

export async function createPost(formData: FormData) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Unauthorized' }
  }

  const content = formData.get('content') as string
  const category = formData.get('category') as string || 'general'
  const image = formData.get('image') as File

  let imageUrl = null

  if (image && image.size > 0) {
    const fileExt = image.name.split('.').pop()
    const fileName = `${user.id}/${Date.now()}.${fileExt}`
    const { error: uploadError } = await supabase.storage
      .from('post_images')
      .upload(fileName, image)

    if (uploadError) {
      return { error: uploadError.message }
    }

    const { data: { publicUrl } } = supabase.storage
      .from('post_images')
      .getPublicUrl(fileName)

    imageUrl = publicUrl
  }

  const { error } = await supabase.from('posts').insert({
    content,
    category,
    image_url: imageUrl,
    author_id: user.id,
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/')
  revalidatePath(`/profile/${user.user_metadata.username}`)
  return { success: true }
}

export async function updateProfile(formData: FormData) : Promise<any> {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: 'Unauthorized' }
  }

  const fullName = formData.get('fullName') as string
  const bio = formData.get('bio') as string
  const location = formData.get('location') as string
  const website = formData.get('website') as string
  const avatar = formData.get('avatar') as File

  let avatarUrl = null

  if (avatar && avatar.size > 0) {
    const fileExt = avatar.name.split('.').pop()
    const fileName = `${user.id}/${Date.now()}.${fileExt}`
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(fileName, avatar)

    if (uploadError) {
      return { error: uploadError.message }
    }

    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(fileName)

    avatarUrl = publicUrl
  }

  const updates: any = {
    full_name: fullName,
    bio,
    location,
    website,
    updated_at: new Date().toISOString(),
  }

  if (avatarUrl) {
    updates.avatar_url = avatarUrl
  }

  const { error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath(`/profile/${user.user_metadata.username}`)
  revalidatePath('/profile/edit')
  return { success: true }
}

export async function toggleFollow(userId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Unauthorized' }

  // Check if already following
  const { data: existingFollow } = await supabase
    .from('follows')
    .select('*')
    .eq('follower_id', user.id)
    .eq('following_id', userId)
    .single()

  if (existingFollow) {
    // Unfollow
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', user.id)
      .eq('following_id', userId)

    if (error) return { error: error.message }
  } else {
    // Follow
    const { error } = await supabase
      .from('follows')
      .insert({
        follower_id: user.id,
        following_id: userId,
      })

    if (error) return { error: error.message }

    // Send Notification
    if (user.id !== userId) {
      await supabase.from('notifications').insert({
        user_id: userId,
        actor_id: user.id,
        type: 'follow',
      })
    }
  }

  revalidatePath(`/profile/[username]`, 'page') // Might need a better way to revalidate specific profile
  revalidatePath('/')
  return { success: true }
}

export async function toggleLike(postId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Unauthorized' }

  const { data: existingLike } = await supabase
    .from('likes')
    .select('*')
    .eq('user_id', user.id)
    .eq('post_id', postId)
    .single()

  if (existingLike) {
    // Unlike
    const { error } = await supabase
      .from('likes')
      .delete()
      .eq('user_id', user.id)
      .eq('post_id', postId)

    if (error) return { error: error.message }
    
    // Decrement like count
    await supabase.rpc('decrement_like_count', { post_id: postId })
  
  
//NOTE
    //RPC = Remote Procedure Call
    //In Supabase:
    //An RPC is a PostgreSQL function that you call like an API.

    /*Why not just do this instead?
    update posts set like_count = like_count + 1

    Because of race conditions ⚠️

    If:  100 users like the same post at the same time

    --Without RPC:  Some likes get lost

    --With RPC:  Database guarantees atomic execution

    No data corruption

    Simple analogy:

    Normal update = “please increase”

    RPC = “lock → increase → unlock” (safe)

    Rule of thumb
    If something is a counter / money / stats, use RPC. */

  } else {
    // Like
    const { error } = await supabase
      .from('likes')
      .insert({
        user_id: user.id,
        post_id: postId,
      })

    if (error) return { error: error.message }

    // Increment like count
    await supabase.rpc('increment_like_count', { post_id: postId })

    // Send Notification
    const { data: post } = await supabase.from('posts').select('author_id').eq('id', postId).single()
    if (post && post.author_id !== user.id) {
      await supabase.from('notifications').insert({
        user_id: post.author_id,
        actor_id: user.id,
        type: 'like',
        resource_id: postId,
      })
    }
  }

  revalidatePath('/')
  revalidatePath(`/post/${postId}`)
  return { success: true }
}

export async function addComment(formData: FormData) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Unauthorized' }

  const postId = formData.get('postId') as string
  const content = formData.get('content') as string

  const { error } = await supabase
    .from('comments')
    .insert({
      user_id: user.id,
      post_id: postId,
      content,
    })

  if (error) return { error: error.message }

  // Increment comment count
  await supabase.rpc('increment_comment_count', { post_id: postId })

  // Send Notification
  const { data: post } = await supabase.from('posts').select('author_id').eq('id', postId).single()
  if (post && post.author_id !== user.id) {
    await supabase.from('notifications').insert({
      user_id: post.author_id,
      actor_id: user.id,
      type: 'comment',
      resource_id: postId,
    })
  }

  revalidatePath(`/post/${postId}`)
  revalidatePath('/')
  return { success: true }
}

export async function deleteComment(commentId: string, postId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Unauthorized' }

  const { error } = await supabase
    .from('comments')
    .delete()
    .eq('id', commentId)
    .eq('user_id', user.id)

  if (error) return { error: error.message }

  // Decrement comment count
  await supabase.rpc('decrement_comment_count', { post_id: postId })

  revalidatePath(`/post/${postId}`)
  revalidatePath('/')
  return { success: true }
}

export async function adminDeletePost(postId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Unauthorized' }

  // Verify admin role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return { error: 'Unauthorized: Admin access required' }
  }

  const { error } = await supabase
    .from('posts')
    .delete()
    .eq('id', postId)

  if (error) return { error: error.message }

  revalidatePath('/')
  revalidatePath('/admin/posts')
  return { success: true }
}

export async function adminDeleteUser(userId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: 'Unauthorized' }

  // Verify admin role
  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'admin') {
    return { error: 'Unauthorized: Admin access required' }
  }

  const { error } = await supabase
    .from('profiles')
    .delete()
    .eq('id', userId)

  if (error) return { error: error.message }

  revalidatePath('/admin/users')
  return { success: true }
}
