import {validate} from 'class-validator'
import {ValidationErrorMapper} from '../learning-catalogue/validator/validationErrorMapper'
import {SubmittableForm} from '../controllers/models/submittableForm'
import {ClassConstructor, plainToInstance} from 'class-transformer'

export type errorsField = {
	[p: string]: string[]
}

export type errorsType = {
	fields: errorsField
}

export async function validateAndMapErrors(object: any, groups?: string[]): Promise<errorsType | undefined> {
	const validationErrors = await validate(object, { skipMissingProperties: false, groups })
	if (validationErrors.length > 0) {
		const errors = ValidationErrorMapper.map(validationErrors)
		Object.keys(errors.fields).forEach(k => {
			const v = errors.fields[k]
			if (v.length > 1) {
				errors.fields[k] = [v[0]]
			}
		})
		return errors
	}
}

export async function validateSubmittableForm<T extends SubmittableForm>(model: T, groups?: string[]): Promise<T> {
	const errors = await validateAndMapErrors(model, groups)
	if (errors) model.errors = errors
	return model
}

export async function transformAndValidateSubmittableForm<T extends SubmittableForm>(data: any, dtoClass: ClassConstructor<T>, groups?: string[]): Promise<T> {
	const model = plainToInstance(dtoClass, data)
	const errors = await validateAndMapErrors(model, groups)
	if (errors) model.errors = errors
	return model
}