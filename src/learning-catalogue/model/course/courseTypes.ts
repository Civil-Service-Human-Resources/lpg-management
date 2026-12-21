export const courseVisibilities = ['PUBLIC', 'PRIVATE'] as const
export type courseVisibility = typeof courseVisibilities[number]

export const levels = ['AWARENESS', 'WORKING', 'PRACTITIONER', 'EXPERT'] as const
export type courseLevel =  typeof levels[number]

export type courseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export type moduleType = 'face-to-face' | 'link' | 'video' | 'elearning' | 'file'
export type courseType = moduleType & 'blended' | 'unknown'