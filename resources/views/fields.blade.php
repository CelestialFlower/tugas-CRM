@foreach(['name'=>'Nama','business_name'=>'Nama usaha (opsional)','phone'=>'No. HP','address'=>'Alamat'] as $f=>$label)
  <label>{{ $label }}</label><input name="{{ $f }}" value="{{ old($f, auth()->user()?->$f) }}" class="form-control mb-2" @required($f !== 'business_name')>
@endforeach
<label>Segmen pelanggan</label>
<select name="segment" class="form-select mb-2">
  @foreach(['rumahan'=>'Rumahan','kedai_kopi'=>'Kedai Kopi','roastery_reseller'=>'Roastery/Reseller','pengepul'=>'Pengepul'] as $v=>$l)
    <option value="{{ $v }}" @selected(old('segment', auth()->user()?->segment) === $v)>{{ $l }}</option>
  @endforeach
</select>
