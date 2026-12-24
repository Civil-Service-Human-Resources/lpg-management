import {courseLevel, courseVisibility} from '../../../learning-catalogue/model/course/courseTypes'
import {IsNotEmpty, MaxLength} from 'class-validator'
import {MultipageObject, Resource, SubmittableForm} from '../../models/submittableForm'

export type CreateCourseGroup = 'visibility' | 'title' | 'details' | 'level'

export class CreateCourseModel extends SubmittableForm implements MultipageObject<CreateCourseGroup>, Resource {
	id: string

	@IsNotEmpty({
		groups: ['visibility'],
		message: 'course.validation.visibility.empty',
	})
	visibility: courseVisibility

	@IsNotEmpty({
		groups: ['title'],
		message: 'course.validation.title.empty',
	})
	title: string
	topicId?: string

	@IsNotEmpty({
		groups: ['details'],
		message: 'course.validation.shortDescription.empty',
	})
	@MaxLength(160, {
		groups: ['details'],
		message: 'course.validation.shortDescription.maxLength',
	})
	shortDescription: string

	@IsNotEmpty({
		groups: ['details'],
		message: 'course.validation.description.empty',
	})
	@MaxLength(1500, {
		groups: ['details'],
		message: 'course.validation.description.maxLength',
	})
	description: string
	learningOutcomes?: string
	preparation?: string

	level?: courseLevel

	updateWithForm(object: this, groups?: CreateCourseGroup[]): void {
		(groups || ['visibility', 'title', 'details', 'level']).forEach(g => {
			if (g === 'visibility') {
				this.visibility = object.visibility
			}
			if (g === 'title') {
				this.title = object.title
				this.topicId = object.topicId
			}
			if (g === 'details') {
				this.description = object.description
				this.shortDescription = object.shortDescription
				this.learningOutcomes = object.learningOutcomes
				this.preparation = object.preparation
			}
			if (g === 'level') {
				this.level = object.level
			}
		})
	}

}