import { ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';

@ValidatorConstraint({ name: 'contactOrGroup', async: false })
export class ContactOrGroupValidator implements ValidatorConstraintInterface {
    validate(value: any, args: ValidationArguments) {
        const obj = args.object as any;
        return !!(obj.contactId || obj.groupId);
    }

    defaultMessage(args: ValidationArguments) {
        return 'Either contactId or groupId must be provided';
    }
}
