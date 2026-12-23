import {errorsField, errorsType} from '../../validators/util'

export interface ISubmittableForm {
	errors?: errorsType
	addError(error: errorsField): void
	hasErrors(): boolean
}

export class SubmittableForm implements ISubmittableForm {
	public errors?: errorsType

	constructor(errors?: errorsType) {
		this.errors = errors
	}

	addError(error: errorsField) {
		if (this.errors === undefined) {
			this.errors = { fields: {} }
		}
		for (const field of Object.keys(error)) {
			if (this.errors.fields[field] === undefined) {
				this.errors.fields[field] = []
			}
			this.errors.fields[field].push(...error[field])
		}
	}

	hasErrors() {
		return this.errors !== undefined && Object.keys(this.errors.fields).length > 0;
	}
}

export interface Resource {
	id: string
}

export interface UpdatableForm<ValidGroups extends string = string> extends ISubmittableForm {
	updateWithForm(object: this, groups?: ValidGroups[]): void
}

export interface MultipageObject<ValidGroups extends string = string> extends UpdatableForm<ValidGroups> {
}

export interface MultipageResource<ValidGroups extends string = string> extends MultipageObject<ValidGroups>, Resource {

}

export interface CreateResourceResponse<T extends Resource> {
	resource: T
	success: boolean
	message?: {[key: string]: string}
}

export interface PageModelCreateService<T extends Resource, R extends Resource> {
	createResource(model: T): Promise<CreateResourceResponse<R>>
}