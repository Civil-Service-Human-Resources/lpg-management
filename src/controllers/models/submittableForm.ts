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

export interface UpdatableForm<ValidGroups extends string = string> extends ISubmittableForm {
	updateWithForm(object: this, groups?: ValidGroups[]): void
}

export interface MultipageObject<ValidGroups extends string = string> extends UpdatableForm<ValidGroups> {
}

export interface PageModelCreateService<T> {
	createResource(model: T): Promise<void>
}